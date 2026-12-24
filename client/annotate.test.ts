import { expect, test } from 'vitest';
import { annotate, type Fragment } from './annotate.ts';

const text = '10:42 Олег: Привет. Я закрою баг.\nАня: Срок: среда.\nитого: два дела';
const join = (fragments: Fragment[]) => fragments.map((fragment) => fragment.text).join('');
const pick = (fragments: Fragment[], kind: Fragment['kind']) =>
  fragments.filter((fragment) => fragment.kind === kind).map((fragment) => fragment.text);

test.each([null, 'нет такой фразы'])('без цитаты отмечает только говорящих: %s', (quote) => {
  const fragments = annotate(text, quote);
  expect(join(fragments)).toBe(text);
  expect(pick(fragments, 'speaker')).toEqual(['10:42 Олег:', 'Аня:']);
  expect(pick(fragments, 'quote')).toEqual([]);
});

test('выделяет цитату, не теряя ни знака', () => {
  const fragments = annotate(text, 'Я закрою баг.');
  expect(join(fragments)).toBe(text);
  expect(pick(fragments, 'speaker')).toEqual(['10:42 Олег:', 'Аня:']);
  expect(pick(fragments, 'quote')).toEqual(['Я закрою баг.']);
});

test('не принимает продолжение строки после цитаты за говорящего', () => {
  const fragments = annotate('Аня: Срок: среда.', 'Аня: ');
  expect(pick(fragments, 'speaker')).toEqual([]);
});
