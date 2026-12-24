import OpenAI from 'openai';
import { meetingSummarySchema, type MeetingSummary } from '../shared/contract.ts';
import { AppError } from './errors.ts';
import { SYSTEM_PROMPT } from './prompt.ts';

export type Summarize = (transcript: string, signal: AbortSignal) => Promise<MeetingSummary>;

export function createSummarizer(client: OpenAI, model: string, timeoutMs = 180_000): Summarize {
  return async (transcript, signal) => {
    // DeepSeek сразу присылает заголовки, а результат позже. Таймаут SDK ждёт только
    // заголовки, поэтому время всего запроса ограничиваем сами.
    const timeout = AbortSignal.timeout(timeoutMs);

    const completion = await client.chat.completions
      .create(
        {
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: `<transcript>\n${transcript}\n</transcript>` },
          ],
          response_format: { type: 'json_object' },
          reasoning_effort: 'low',
          max_tokens: 32_000,
        },
        { signal: AbortSignal.any([signal, timeout]) },
      )
      .catch((error: unknown) => {
        throw timeout.aborted ? timeoutError(error) : toAppError(error);
      });

    const choice = completion.choices[0];
    if (choice?.finish_reason === 'content_filter') {
      throw new AppError(
        422,
        'model_refusal',
        'Модель отказалась обрабатывать этот текст. Попробуйте убрать из него чувствительные фрагменты.',
      );
    }
    if (choice?.finish_reason !== 'stop') throw invalidOutput(choice?.finish_reason);
    return keepExactQuotes(parseSummary(choice.message.content), transcript);
  };
}

/** Режим JSON не гарантирует нужные поля, а иногда возвращает пустую строку. */
function parseSummary(content: string | null): MeetingSummary {
  let json: unknown;
  try {
    json = JSON.parse(content ?? '');
  } catch {
    // Текст ошибки JSON.parse содержит кусок ответа, в лог его не передаём.
    throw invalidOutput('ответ не является JSON');
  }
  const parsed = meetingSummarySchema.safeParse(json);
  if (!parsed.success) throw invalidOutput(parsed.error);
  return parsed.data;
}

/** Модель может пересказать цитату. Оставляем только те, что действительно есть в тексте. */
function keepExactQuotes(result: MeetingSummary, transcript: string): MeetingSummary {
  return {
    ...result,
    tasks: result.tasks.map((task) => ({
      ...task,
      quote: task.quote && transcript.includes(task.quote) ? task.quote : null,
    })),
  };
}

function invalidOutput(cause: unknown) {
  return new AppError(
    502,
    'invalid_model_output',
    'Модель вернула неполный ответ. Попробуйте ещё раз.',
    { cause },
  );
}

function timeoutError(cause: unknown) {
  return new AppError(
    504,
    'model_timeout',
    'Модель не успела ответить. Попробуйте ещё раз или сократите текст.',
    { cause },
  );
}

/** Временные сбои SDK уже повторил сам. Сюда доходит то, что повтор не исправил. */
function toAppError(error: unknown): unknown {
  if (!(error instanceof OpenAI.APIError)) return error;

  switch (error.status) {
    case 400: // неверный запрос
    case 401: // неверный ключ
    case 402: // закончились средства
    case 403:
    case 404:
    case 422: // неверные параметры, например название модели
      return new AppError(
        503,
        'model_not_configured',
        'Сервис не может подключиться к языковой модели. Администратору нужно проверить ключ API, баланс и название модели.',
        { cause: error },
      );
    case 429:
      return new AppError(
        429,
        'rate_limited',
        'Слишком много запросов к модели. Подождите минуту и попробуйте снова.',
        { cause: error },
      );
    case 504:
      return timeoutError(error);
    default:
      return new AppError(
        502,
        'model_unavailable',
        'Языковая модель сейчас недоступна. Попробуйте ещё раз чуть позже.',
        { cause: error },
      );
  }
}
