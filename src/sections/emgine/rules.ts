import { clamp, ease } from '../../shared/maths';

/** Grip strengths, as a share of a full squeeze. */
export const GREEN = { low: 0.5, high: 0.76 };
export const TOUCH = 0.45;
const BREAK = 0.86;
const HOLD_SECONDS = 2;
const FLEX_SECONDS = 0.95;
const RELAX_SECONDS = 1.7;

export interface Grip {
  strength: number;
  held: number;
  egg: 'whole' | 'broken' | 'held';
}

export const newGrip = (): Grip => ({ strength: 0, held: 0, egg: 'whole' });

export function squeeze(grip: Grip, flexing: boolean, dt: number): Grip {
  const target = flexing ? 1 : 0;
  const strength = grip.strength + (target - grip.strength) * ease(dt, flexing ? FLEX_SECONDS : RELAX_SECONDS);
  if (grip.egg !== 'whole') return strength < 0.08 && !flexing ? { ...newGrip(), strength } : { ...grip, strength };
  if (strength > BREAK) return { strength, held: 0, egg: 'broken' };
  const inBand = strength > GREEN.low && strength < GREEN.high;
  const held = clamp(grip.held + (inBand ? dt : -dt), 0, HOLD_SECONDS);
  return { strength, held, egg: held === HOLD_SECONDS ? 'held' : 'whole' };
}

export function describe({ strength, held, egg }: Grip): string {
  if (egg === 'broken') return 'Broken. The hand is fine, breakfast is not. Let go to get a new egg.';
  if (egg === 'held') return 'Held it. That is what the real one does with a real arm.';
  if (strength > GREEN.low && strength < GREEN.high) return `Good grip. Hold it there: ${Math.ceil(HOLD_SECONDS - held)}`;
  if (strength >= GREEN.high) return 'Easy. Let go a bit.';
  return strength > 0.1 ? 'More. Flex harder.' : 'The egg is fine so far.';
}
