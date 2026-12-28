import { expect, test } from 'vitest';
import { seeded } from '../../shared/maths';
import { Tumour } from './rules';

function play(seed: number, secondsBetweenDoses: number | null) {
  const model = new Tumour(seeded(seed));
  let next = 0;
  for (let t = 0; t < 120 && model.outcome === 'running'; t += 1 / 30) {
    if (secondsBetweenDoses !== null && t >= next) {
      model.dose();
      next += secondsBetweenDoses;
    }
    model.step(1 / 30);
  }
  return model.outcome;
}
const seeds = Array.from({ length: 20 }, (_, i) => i + 1);

test('spaced doses usually cure', () => {
  expect(seeds.filter((seed) => play(seed, 2.5) === 'cured').length).toBeGreaterThanOrEqual(15);
});
test('dosing in a rush poisons the patient', () => {
  expect(seeds.filter((seed) => play(seed, 0.2) === 'toxic').length).toBeGreaterThanOrEqual(18);
});
test('no treatment lets it grow', () => {
  expect(seeds.slice(0, 5).map((seed) => play(seed, null))).toEqual(Array(5).fill('grown'));
});
