export const GUESTS = ['Nan', 'Pete', 'Carol', 'Dev', 'Priya', 'Tom'] as const;
export type Guest = (typeof GUESTS)[number];

export const FIRST_SEATS: Guest[] = ['Nan', 'Tom', 'Pete', 'Carol', 'Priya', 'Dev'];

export interface Wish {
  words: string;
  pair: [Guest, Guest];
  together: boolean;
}

export const WISHES: Wish[] = [
  { words: 'Pete and Carol are not speaking.', pair: ['Pete', 'Carol'], together: false },
  { words: 'Nan needs Priya next to her.', pair: ['Nan', 'Priya'], together: true },
  { words: 'Tom swears. Keep him away from Nan.', pair: ['Tom', 'Nan'], together: false },
  { words: 'Dev and Carol want a catch-up.', pair: ['Dev', 'Carol'], together: true },
];

export function granted({ pair, together }: Wish, seats: Guest[]): boolean {
  const gap = Math.abs(seats.indexOf(pair[0]) - seats.indexOf(pair[1]));
  const neighbours = gap === 1 || gap === seats.length - 1;
  return neighbours === together;
}

export function swap(seats: Guest[], a: Guest, b: Guest): Guest[] {
  return seats.map((guest) => (guest === a ? b : guest === b ? a : guest));
}
