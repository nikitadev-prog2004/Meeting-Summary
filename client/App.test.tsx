// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from './App.tsx';

const text = 'Договорились выпустить первую версию в пятницу. Аня подготовит макет.';
const result = {
  summary: 'Первая версия выйдет в пятницу.',
  tasks: [
    { title: 'Подготовить макет', assignee: 'Аня', deadline: null, quote: 'Аня подготовит макет' },
    { title: 'Предупредить поддержку', assignee: null, deadline: 'до среды', quote: null },
  ],
};

const fetchMock = vi.fn();
const scrollIntoView = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  scrollIntoView.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  // В jsdom этих функций нет.
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('scrollTo', () => {});
  Element.prototype.scrollIntoView = scrollIntoView;
});
afterEach(cleanup);

const field = () => screen.getByLabelText<HTMLTextAreaElement>('Текст встречи');
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Составить резюме' }));

test('просит ввести текст и не отправляет запрос, если в поле только пробелы', async () => {
  render(<App />);
  await userEvent.type(field(), '   ');
  await submit();

  expect(screen.getByRole('alert').textContent).toContain('Введите текст встречи');
  expect(document.activeElement).toBe(field());
  expect(fetchMock).not.toHaveBeenCalled();
});

test('показывает загрузку, затем резюме и задачи', async () => {
  let respond!: (response: Response) => void;
  fetchMock.mockReturnValue(new Promise((resolve) => (respond = resolve)));
  render(<App />);
  await userEvent.type(field(), text);
  await submit();

  expect(screen.getByRole('status').textContent).toBe('Обрабатываем текст встречи');
  expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({ transcript: text });
  respond(Response.json(result));

  expect(await screen.findByText(result.summary)).toBeTruthy();
  const [first, second] = screen.getAllByRole('listitem');
  expect(within(first!).getByText('Аня')).toBeTruthy();
  expect(within(first!).getByText('Срок не назван')).toBeTruthy();
  expect(within(second!).getByText('Не назначен')).toBeTruthy();
  expect(within(second!).getByText('до среды')).toBeTruthy();

  expect(screen.getByText(/Стоит уточнить/).textContent).toBe(
    'Стоит уточнить: кто отвечает за 1 задачу и сроки для 1 задачи.',
  );

});

test('выделяет в тексте фразу задачи только по нажатию', async () => {
  const [first] = result.tasks;
  const tasks = [first, { ...first, title: 'Выпустить версию', quote: 'выпустить первую версию' }];
  fetchMock.mockResolvedValue(Response.json({ ...result, tasks }));
  render(<App />);
  await userEvent.type(field(), text);
  await submit();
  const transcript = await screen.findByRole('region', { name: 'Текст встречи' });
  const marked = () => [...transcript.querySelectorAll('mark')].map((mark) => mark.textContent);
  expect(marked()).toEqual([]);

  await userEvent.click(screen.getByRole('button', { name: 'Показать в тексте: Подготовить макет' }));
  expect(marked()).toEqual(['Аня подготовит макет']);
  expect(scrollIntoView).toHaveBeenCalledTimes(1);

  await userEvent.click(screen.getByRole('button', { name: 'Показать в тексте: Выпустить версию' }));
  expect(marked()).toEqual(['выпустить первую версию']);

  await userEvent.click(screen.getByRole('button', { name: 'Убрать выделение: Выпустить версию' }));
  expect(marked()).toEqual([]);
});

test('прямо сообщает, что задач не было', async () => {
  fetchMock.mockResolvedValue(Response.json({ summary: 'Обменялись новостями.', tasks: [] }));
  render(<App />);
  await userEvent.type(field(), text);
  await submit();

  expect(await screen.findByText('На этой встрече задачи не обсуждали.')).toBeTruthy();
});

test('после ошибки сохраняет текст и позволяет повторить', async () => {
  fetchMock
    .mockResolvedValueOnce(
      Response.json({ error: { code: 'rate_limited', message: 'Подождите минуту.' } }, { status: 429 }),
    )
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(Response.json(result));
  render(<App />);
  await userEvent.type(field(), text);
  await submit();

  expect(await screen.findByText('Подождите минуту.')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Изменить текст' }));
  expect(field().value).toBe(text);
  await submit();
  expect(await screen.findByText(/Нет связи с сервером/)).toBeTruthy();

  await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
  expect(await screen.findByText(result.summary)).toBeTruthy();
});

test('отмена возвращает к началу, поздний ответ не появляется', async () => {
  let respond!: (response: Response) => void;
  fetchMock.mockReturnValue(new Promise((resolve) => (respond = resolve)));
  render(<App />);
  await userEvent.type(field(), text);
  await submit();
  await userEvent.click(screen.getByRole('button', { name: 'Отменить' }));
  respond(Response.json(result));
  await new Promise((resolve) => setTimeout(resolve));

  expect(screen.queryByText(result.summary)).toBeNull();
  expect(field().value).toBe(text);
});

test('готовое резюме не теряется, если вернуться к вводу', async () => {
  fetchMock.mockResolvedValue(Response.json(result));
  render(<App />);
  await userEvent.type(field(), text);
  await submit();
  await userEvent.click(await screen.findByRole('button', { name: 'Новая встреча' }));

  expect(field().value).toBe('');
  await userEvent.click(screen.getByRole('button', { name: 'Вернуться к готовому резюме' }));
  expect(screen.getByText(result.summary)).toBeTruthy();
});
