export const FULL_LOAD = 7;
const SLIMMEST = 14;

export interface Span {
  x: number;
  w: number;
}

/** What stays on the stack when a box lands on the one below, and what hangs over. Null means it missed. */
export function land(below: Span, box: Span): { kept: Span; overhang: Span[] } | null {
  const left = Math.max(below.x, box.x);
  const right = Math.min(below.x + below.w, box.x + box.w);
  if (right - left < SLIMMEST) return null;
  const overhang = [
    { x: box.x, w: left - box.x },
    { x: right, w: box.x + box.w - right },
  ].filter((span) => span.w > 0);
  return { kept: { x: left, w: right - left }, overhang };
}
