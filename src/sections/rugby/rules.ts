import { TAU, type Point } from '../../shared/maths';

export const TRY_LINE = 60;
const SAMPLE = 9;
const TURN = 0.6;
const KICK_LENGTH = 170;

export type Action = 'carry' | 'pass' | 'kick';
export interface Leg {
  action: Action;
  points: Point[];
}

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const heading = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);

function turnBetween(a: number, b: number) {
  const gap = Math.abs(a - b);
  return gap > Math.PI ? TAU - gap : gap;
}

/** Flat or backwards is a pass, long and forwards is a kick, the rest is a carry. Speed is ignored. */
function classify(from: Point, to: Point): Action {
  const length = distance(from, to);
  const upfield = from[1] - to[1];
  if (upfield < length * 0.35) return 'pass';
  return length > KICK_LENGTH ? 'kick' : 'carry';
}

/** Split one drawn line at its corners and name each leg. Returns nothing for a tap or a dot. */
export function readMove(line: Point[]): Leg[] {
  const points = line.slice(0, 1);
  for (const point of line) if (distance(point, points[points.length - 1]) > SAMPLE) points.push(point);
  if (points.length < 3) return [];
  const cuts = [0];
  for (let i = 3; i < points.length - 3; i++) {
    const turn = turnBetween(heading(points[i - 3], points[i]), heading(points[i], points[i + 3]));
    if (turn > TURN && i - cuts[cuts.length - 1] > 4) cuts.push(i);
  }
  cuts.push(points.length - 1);
  return cuts.slice(1).map((end, i) => ({
    action: classify(points[cuts[i]], points[end]),
    points: points.slice(cuts[i], end + 1),
  }));
}

const PLURAL: Record<Action, string> = { carry: 'carries', pass: 'passes', kick: 'kicks' };

export const isTry = (legs: Leg[]) => legs[legs.length - 1].points.slice(-1)[0][1] < TRY_LINE;

export function commentary(legs: Leg[]): string {
  const counts = (['carry', 'pass', 'kick'] as const).map((action) => {
    const n = legs.filter((leg) => leg.action === action).length;
    return `${n} ${n === 1 ? action : PLURAL[action]}`;
  });
  return `${counts.join(', ')}.${isTry(legs) ? ' And over the line. Try!' : ''}`;
}
