import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { MAX_TRANSCRIPT_LENGTH } from '../shared/limits.ts';
import { createApp } from './app.ts';
import { AppError } from './errors.ts';

const summarize = vi.fn();
let server: Server;

beforeEach(async () => {
  summarize.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  server = createApp(summarize).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
});

afterEach(() => {
  server.closeAllConnections();
  server.close();
});

function post(body: string, signal?: AbortSignal) {
  const { port } = server.address() as AddressInfo;
  return fetch(`http://127.0.0.1:${port}/api/summary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    signal,
  });
}

test('возвращает результат обработки', async () => {
  const result = { summary: 'Обсудили план.', tasks: [] };
  summarize.mockResolvedValue(result);

  const response = await post(JSON.stringify({ transcript: 'Обсудили план' }));

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(result);
  expect(summarize).toHaveBeenCalledWith('Обсудили план', expect.any(AbortSignal));
});

test.each([
  ['пробелы', JSON.stringify({ transcript: ' \n ' }), 400, 'empty_transcript'],
  ['нет поля', '{}', 400, 'empty_transcript'],
  ['испорченный JSON', '{"transcript":', 400, 'bad_request'],
  ['длинный текст', JSON.stringify({ transcript: 'я'.repeat(MAX_TRANSCRIPT_LENGTH + 1) }), 413, 'transcript_too_long'],
  ['огромное тело', JSON.stringify({ transcript: 'я'.repeat(1_500_000) }), 413, 'transcript_too_long'],
])('не вызывает модель: %s', async (_name, body, status, code) => {
  const response = await post(body);

  expect(response.status).toBe(status);
  expect((await response.json()).error.code).toBe(code);
  expect(summarize).not.toHaveBeenCalled();
});

test('передаёт понятную ошибку и скрывает неожиданную', async () => {
  summarize.mockRejectedValueOnce(new AppError(429, 'rate_limited', 'Подождите минуту.'));
  const known = await post('{"transcript":"текст"}');
  expect(known.status).toBe(429);
  expect((await known.json()).error.message).toBe('Подождите минуту.');

  summarize.mockRejectedValueOnce(new Error('секретная подробность'));
  const unknown = await post('{"transcript":"текст"}');
  expect(unknown.status).toBe(500);
  expect(await unknown.text()).not.toContain('секретная');
});

test('останавливает модель, когда клиент отменил запрос', async () => {
  let modelSignal: AbortSignal | undefined;
  summarize.mockImplementation((_text, signal: AbortSignal) => {
    modelSignal = signal;
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  });
  const request = new AbortController();
  const response = post('{"transcript":"текст"}', request.signal).catch(() => 'отменён');

  await vi.waitFor(() => expect(modelSignal).toBeDefined());
  request.abort();

  expect(await response).toBe('отменён');
  await vi.waitFor(() => expect(modelSignal!.aborted).toBe(true));
});
