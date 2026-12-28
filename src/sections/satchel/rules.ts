import type { Random } from '../../shared/maths';
import { between } from '../../shared/maths';

export const PIECES = 12;
/** A critical message in Satchel is cut into 12 pieces, and any four rebuild it. */
export const ENOUGH = 4;
export const HOLD = 3;
export const DAY_SECONDS = 36;
/** Places along the road, from 0 at one edge of the map to 1 at the other. */
export const CLINIC = 0.17;
export const RANGE = 0.085;
export const HOSPITAL = 0.88;
const START = -0.06;
const GAP_SECONDS = 3.2;
const BREAKDOWN_CHANCE = 0.35;
const SPEEDS = { ambulance: 0.115, van: 0.085, motorbike: 0.13 };

export type Kind = keyof typeof SPEEDS;
const KINDS = Object.keys(SPEEDS) as Kind[];

export interface Vehicle {
  kind: Kind;
  road: number;
  at: number;
  pieces: number[];
  /** Where it will stop for good, if it is carrying anything by then. */
  breaksAt: number;
}

export interface Mail {
  left: number[];
  arrived: number[];
  vehicles: Vehicle[];
  untilNext: number;
  /** Seconds since the first piece was handed over. */
  day: number;
  outcome: 'waiting' | 'opened' | 'flagged';
}

export const newMail = (): Mail => ({
  left: Array.from({ length: PIECES }, (_, i) => i + 1),
  arrived: [],
  vehicles: [],
  untilNext: 0,
  day: 0,
  outcome: 'waiting',
});

export const isBroken = (vehicle: Vehicle) => vehicle.pieces.length > 0 && vehicle.at >= vehicle.breaksAt;
export const inRange = (vehicle: Vehicle) => Math.abs(vehicle.at - CLINIC) <= RANGE;

function newVehicle(random: Random): Vehicle {
  return {
    kind: KINDS[Math.floor(random() * KINDS.length)],
    road: Math.floor(random() * 3),
    at: START,
    pieces: [],
    breaksAt: random() < BREAKDOWN_CHANCE ? between(random, 0.4, 0.76) : Infinity,
  };
}

/** The piece goes to the vehicle in range that will leave soonest. Null means nobody can take it. */
export function handOver(mail: Mail): { mail: Mail; to: Vehicle } | null {
  const [taker] = mail.vehicles.filter((v) => inRange(v) && v.pieces.length < HOLD).sort((a, b) => b.at - a.at);
  if (!taker || !mail.left.length) return null;
  const [piece, ...left] = mail.left;
  const to = { ...taker, pieces: [...taker.pieces, piece] };
  return { to, mail: { ...mail, left, vehicles: mail.vehicles.map((v) => (v === taker ? to : v)) } };
}

export function advance(mail: Mail, dt: number, random: Random): Mail {
  const moved = mail.vehicles.map((v) => (isBroken(v) ? v : { ...v, at: v.at + SPEEDS[v.kind] * dt }));
  const arrived = [...mail.arrived, ...moved.filter((v) => v.at >= HOSPITAL).flatMap((v) => v.pieces)];
  const vehicles = moved.filter((v) => v.at < HOSPITAL);
  const due = mail.untilNext <= dt;
  if (due) vehicles.push(newVehicle(random));
  const next = { ...mail, arrived, vehicles, untilNext: due ? GAP_SECONDS : mail.untilNext - dt };
  if (mail.left.length === PIECES || mail.outcome !== 'waiting') return next;

  const day = mail.day + dt;
  const onTheRoad = vehicles.filter((v) => !isBroken(v)).flatMap((v) => v.pieces).length;
  const hopeless = arrived.length + onTheRoad + mail.left.length < ENOUGH;
  const outcome = arrived.length >= ENOUGH ? 'opened' : hopeless || day >= DAY_SECONDS ? 'flagged' : 'waiting';
  return { ...next, day, outcome };
}
