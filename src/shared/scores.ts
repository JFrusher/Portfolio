export type Test = 'emgine' | 'tumour' | 'satchel' | 'port' | 'knotwork' | 'sonar' | 'catheter' | 'rugby';

interface Score {
  words: string;
  won: boolean;
}
const scores = new Map<Test, Score>();
const listeners: ((test: Test, words: string) => void)[] = [];

export const onScore = (listener: (test: Test, words: string) => void) => void listeners.push(listener);

/** Remember how a game went, for the last page. A win is never replaced by a loss. */
export function record(test: Test, words: string, won: boolean) {
  if (scores.get(test)?.won && !won) return;
  scores.set(test, { words, won });
  for (const listener of listeners) listener(test, words);
}
