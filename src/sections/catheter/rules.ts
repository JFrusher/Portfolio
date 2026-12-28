import { ease } from '../../shared/maths';

export const LIVES = 3;
/** How far the heart is, in drawing units: about 25 seconds, where the vessel is mid-picture so the heart fits. */
export const HEART = 2310;
const SPEED = 92;
const WIRE = 7;
const NUMB_SECONDS = 0.8;

export interface Run {
  x: number;
  distance: number;
  touches: number;
  /** Seconds left before another wall touch counts. */
  numb: number;
}

export const vesselCentre = (distance: number) => 180 + Math.sin(distance * 0.008) * 78 + Math.sin(distance * 0.019 + 1) * 28;
export const vesselHalfWidth = (distance: number) => 40 - Math.min(12, distance * 0.0055) + Math.sin(distance * 0.03) * 4;

export const newRun = (): Run => ({ x: vesselCentre(0), distance: 0, touches: 0, numb: 1 });
export const centimetres = (run: Run) => Math.floor((run.distance / HEART) * 100);
export const isOver = (run: Run) => run.touches === LIVES || run.distance >= HEART;

export function advance(run: Run, aim: number, dt: number): Run {
  const distance = run.distance + dt * SPEED;
  const x = run.x + (aim - run.x) * ease(dt, 0.11);
  const numb = Math.max(0, run.numb - dt);
  const room = vesselHalfWidth(distance) - WIRE;
  const offset = x - vesselCentre(distance);
  if (Math.abs(offset) <= room) return { x, distance, touches: run.touches, numb };
  const onWall = vesselCentre(distance) + Math.sign(offset) * room;
  const counts = numb === 0;
  return { x: onWall, distance, touches: run.touches + (counts ? 1 : 0), numb: counts ? NUMB_SECONDS : numb };
}
