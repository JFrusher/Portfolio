import { expect, test } from 'vitest';
import { onScore, record } from './scores';

test('a loss is replaced by a win, but not the other way round', () => {
  const heard: string[] = [];
  onScore((_, words) => heard.push(words));
  record('emgine', 'broken', false);
  record('emgine', 'intact', true);
  record('emgine', 'broken', false);
  expect(heard).toEqual(['broken', 'intact']);
});
