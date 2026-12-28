import { expect, test } from 'vitest';
import { advance, HEART, isOver, LIVES, newRun, vesselCentre } from './rules';

function play(aim: (distance: number) => number, seconds: number) {
  let run = newRun();
  for (let t = 0; t < seconds && !isOver(run); t += 1 / 60) run = advance(run, aim(run.distance), 1 / 60);
  return run;
}

test('a steady hand reaches the heart without touching', () => {
  const run = play((d) => vesselCentre(d + 12), 60);
  expect(run.touches).toBe(0);
  expect(run.distance).toBeGreaterThanOrEqual(HEART);
});
test('not steering ends the run', () => expect(play(() => 180, 60).touches).toBe(LIVES));
