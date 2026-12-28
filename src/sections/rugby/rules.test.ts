import { expect, test } from 'vitest';
import { mix, type Point } from '../../shared/maths';
import { commentary, readMove } from './rules';

const draw = (corners: Point[], steps: number): Point[] =>
  corners.slice(1).flatMap((to, i) => Array.from({ length: steps }, (_, k): Point => [mix(corners[i][0], to[0], (k + 1) / steps), mix(corners[i][1], to[1], (k + 1) / steps)]));

const move: Point[] = [[90, 370], [110, 270], [190, 284], [215, 205], [300, 222], [290, 40]];
const actions = (line: Point[]) => readMove(line).map((leg) => leg.action);

test('reads carries, passes and a kick', () => expect(actions(draw(move, 14))).toEqual(['carry', 'pass', 'carry', 'pass', 'kick']));
test('drawing speed does not matter', () => expect(actions(draw(move, 60))).toEqual(actions(draw(move, 14))));
test('knows a try', () => expect(commentary(readMove(draw(move, 14)))).toBe('2 carries, 2 passes, 1 kick. And over the line. Try!'));
test('ignores a tap', () => expect(readMove([[10, 10], [11, 10]])).toEqual([]));
