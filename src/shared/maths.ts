export type Point = [x: number, y: number];
export type Random = () => number;

export const TAU = Math.PI * 2;
export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, t: number) => from + (to - from) * t;
/** Fraction to move towards a target this frame, the same at any frame rate. */
export const ease = (dt: number, seconds: number) => 1 - Math.exp(-dt / seconds);
export const between = (random: Random, low: number, high: number) => low + random() * (high - low);

/** Small seeded generator, so tests and first paint are repeatable. */
export function seeded(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
