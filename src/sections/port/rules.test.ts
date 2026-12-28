import { expect, test } from 'vitest';
import { land } from './rules';

const below = { x: 100, w: 200 };
test('a perfect drop keeps everything', () => expect(land(below, { x: 100, w: 200 })).toEqual({ kept: below, overhang: [] }));
test('an overhang is cut off on the side it hangs', () => {
  expect(land(below, { x: 60, w: 200 })).toEqual({ kept: { x: 100, w: 160 }, overhang: [{ x: 60, w: 40 }] });
  expect(land(below, { x: 150, w: 200 })).toEqual({ kept: { x: 150, w: 150 }, overhang: [{ x: 300, w: 50 }] });
});
test('a miss is a miss', () => expect(land(below, { x: 295, w: 200 })).toBeNull());
