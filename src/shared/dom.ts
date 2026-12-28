export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

/** Returns a setter for a live region. Repeating the same words does not re-announce them. */
export function sayer(id: string) {
  const element = byId(id);
  return (words: string) => {
    if (element.textContent !== words) element.textContent = words;
  };
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)');
