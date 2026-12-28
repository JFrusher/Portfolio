import { expect, test } from 'vitest';
import { advance, LIVES, newRun, vesselCentre } from './rules';

function play(aim: (distance: number) => number, seconds: number) {
  let run = newRun();
  for (let t = 0; t < seconds && run.touches < LIVES; t += 1 / 60) run = advance(run, aim(run.distance), 1 / 60);
  return run;
}

test('a steady hand gets a minute in without touching', () => expect(play((d) => vesselCentre(d + 12), 60).touches).toBe(0));
test('not steering ends the run', () => expect(play(() => 180, 60).touches).toBe(LIVES));
