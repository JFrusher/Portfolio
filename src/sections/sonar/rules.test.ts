import { expect, test } from 'vitest';
import { bearing, contactAt, fleet } from './rules';

test('every ship can be tapped and never leaves the screen', () => {
  const ships = fleet();
  for (let t = 0; t < 600; t += 5)
    for (const ship of ships) {
      const at = bearing(ship, t);
      expect(contactAt(ships, at, t)).toBe(ship);
      expect(at > 20 && at < 340).toBe(true);
    }
});
test('empty sea is empty', () => expect(contactAt(fleet(), 5, 0)).toBeUndefined());
