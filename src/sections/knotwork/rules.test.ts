import { expect, test } from 'vitest';
import { FIRST_SEATS, granted, GUESTS, swap, WISHES, type Guest } from './rules';

const happy = (seats: Guest[]) => WISHES.every((wish) => granted(wish, seats));

test('nobody is happy at the start', () => expect(WISHES.some((wish) => granted(wish, FIRST_SEATS))).toBe(false));
test('there is a plan that suits everyone', () => expect(happy(['Nan', 'Priya', 'Tom', 'Pete', 'Dev', 'Carol'])).toBe(true));
test('the first and last seats are neighbours', () => expect(granted(WISHES[1], ['Nan', 'Pete', 'Dev', 'Carol', 'Tom', 'Priya'])).toBe(true));
test('a swap keeps every guest', () => expect(swap(FIRST_SEATS, 'Nan', 'Dev').toSorted()).toEqual([...GUESTS].sort()));
