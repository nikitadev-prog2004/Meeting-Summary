import OpenAI from 'openai';
import { expect, test, vi } from 'vitest';
import { createSummarizer } from './summarize.ts';

/** Настоящий SDK, подменена только сеть. */
function setup(respond: (init?: RequestInit) => Response | Promise<Response>, timeoutMs?: number) {
  const fetch = vi.fn(async (_url: unknown, init?: RequestInit) => respond(init));
  const client = new OpenAI({ apiKey: 'test', baseURL: 'http://model.test', maxRetries: 0, fetch });
  const summarize = createSummarizer(client, 'test-model', timeoutMs);
  return { fetch, run: (text: string) => summarize(text, new AbortController().signal) };
}

function modelReply(output: unknown, finishReason = 'stop') {
  const content = typeof output === 'string' ? output : JSON.stringify(output);
  return Response.json({
    id: '1',
    object: 'chat.completion',
    created: 0,
    model: 'test-model',
    choices: [{ index: 0, finish_reason: finishReason, message: { role: 'assistant', content } }],
  });
}

const text = 'Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.';
const task = { title: 'Подготовить макет', assignee: 'Аня', deadline: null, quote: 'Аня подготовит макет' };
const output = { summary: 'Первая версия выйдет в пятницу.', tasks: [task] };

test('отправляет текст, просит JSON и возвращает разобранный ответ', async () => {
  const { fetch, run } = setup(() => modelReply(output));

  expect(await run(text)).toEqual(output);

  const body = JSON.parse(String(fetch.mock.calls[0]![1]!.body));
  expect(body.model).toBe('test-model');
  expect(body.messages[1].content).toContain(text);
  expect(body.response_format).toEqual({ type: 'json_object' });
});

test('убирает цитату, которой нет в тексте', async () => {
  const { run } = setup(() => modelReply({ ...output, tasks: [{ ...task, quote: 'Аня сделает макет' }] }));
  expect((await run(text)).tasks[0]!.quote).toBeNull();
});

test.each([
  ['обрезанный JSON', () => modelReply('{"summary":"Перв', 'length'), 'invalid_model_output'],
  ['пустой ответ', () => modelReply('   '), 'invalid_model_output'],
  ['ответ не по схеме', () => modelReply({ summary: 'Итог' }), 'invalid_model_output'],
  ['отказ', () => modelReply('', 'content_filter'), 'model_refusal'],
  ['неверный ключ', () => apiError(401), 'model_not_configured'],
  ['закончились средства', () => apiError(402), 'model_not_configured'],
  ['неверное название модели', () => apiError(400), 'model_not_configured'],
  ['лимит запросов', () => apiError(429), 'rate_limited'],
  ['перегрузка', () => apiError(503), 'model_unavailable'],
  ['нет сети', () => Promise.reject(new TypeError('fetch failed')), 'model_unavailable'],
])('переводит в понятную ошибку: %s', async (_name, respond, code) => {
  await expect(setup(respond).run(text)).rejects.toMatchObject({ code });
});

test('прерывает запрос по таймауту, даже если заголовки уже пришли', async () => {
  const { run } = setup((init) => {
    const body = new ReadableStream({
      start(controller) {
        init!.signal!.addEventListener('abort', () => controller.error(init!.signal!.reason));
      },
    });
    return new Response(body, { headers: { 'Content-Type': 'application/json' } });
  }, 50);
  await expect(run(text)).rejects.toMatchObject({ code: 'model_timeout' });
});

function apiError(status: number) {
  return Response.json({ error: { message: 'x' } }, { status });
}
