import { expect, test } from 'vitest';
import { seeded } from '../../shared/maths';
import { advance, DAY_SECONDS, ENOUGH, handOver, HOLD, inRange, newMail, PIECES, type Mail } from './rules';

const STEP = 1 / 30;

/** Plays a whole message, giving every vehicle up to `each` pieces as it passes. */
function play(seed: number, each: number) {
  const random = seeded(seed);
  let mail = newMail();
  for (let t = 0; t < 90 && mail.outcome === 'waiting'; t += STEP) {
    mail = advance(mail, STEP, random);
    if (mail.vehicles.some((v) => inRange(v) && v.pieces.length < each)) mail = handOver(mail)?.mail ?? mail;
  }
  return mail;
}
const wins = (each: number) => Array.from({ length: 200 }, (_, seed) => play(seed, each)).filter((m) => m.outcome === 'opened').length;

test('nothing is handed over until a vehicle is in range', () => {
  expect(handOver(newMail())).toBeNull();
});

test('the day only starts with the first piece', () => {
  let mail: Mail = newMail();
  const random = seeded(1);
  for (let t = 0; t < DAY_SECONDS * 2; t += STEP) mail = advance(mail, STEP, random);
  expect(mail).toMatchObject({ day: 0, outcome: 'waiting' });
});

test('every message ends opened or flagged, and no piece disappears', () => {
  for (let seed = 0; seed < 50; seed++) {
    const mail = play(seed, HOLD);
    expect(mail.outcome).not.toBe('waiting');
    const all = [...mail.left, ...mail.arrived, ...mail.vehicles.flatMap((v) => v.pieces)];
    expect(all.sort((a, b) => a - b)).toEqual(Array.from({ length: PIECES }, (_, i) => i + 1));
    expect(mail.arrived.length >= ENOUGH).toBe(mail.outcome === 'opened');
  }
});

test('spreading the pieces out usually works, and beats loading up', () => {
  expect(wins(2)).toBeGreaterThan(150);
  expect(wins(2)).toBeGreaterThan(wins(3));
});
