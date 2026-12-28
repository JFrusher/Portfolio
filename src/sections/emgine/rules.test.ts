import { expect, test } from 'vitest';
import { GREEN, newGrip, squeeze } from './rules';

const run = (flex: (strength: number) => boolean, seconds: number) => {
  let grip = newGrip();
  for (let t = 0; t < seconds; t += 1 / 60) {
    grip = squeeze(grip, flex(grip.strength), 1 / 60);
    if (grip.egg !== 'whole') break;
  }
  return grip.egg;
};

test('pulsing the muscle holds the egg', () => expect(run((s) => s < (GREEN.low + GREEN.high) / 2, 10)).toBe('held'));
test('holding on breaks it', () => expect(run(() => true, 10)).toBe('broken'));
test('doing nothing does nothing', () => expect(run(() => false, 10)).toBe('whole'));
test('letting go brings a new egg', () => {
  let grip = { strength: 0.9, held: 0, egg: 'broken' as const } as ReturnType<typeof newGrip>;
  for (let i = 0; i < 600; i++) grip = squeeze(grip, false, 1 / 60);
  expect(grip.egg).toBe('whole');
});
