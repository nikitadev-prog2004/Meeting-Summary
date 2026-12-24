import express, { type ErrorRequestHandler } from 'express';
import { z } from 'zod';
import type { ErrorResponse } from '../shared/contract.ts';
import { MAX_TRANSCRIPT_LENGTH } from '../shared/limits.ts';
import { AppError } from './errors.ts';
import type { Summarize } from './summarize.ts';

const requestSchema = z.object({ transcript: z.string() });

export function createApp(summarize: Summarize) {
  const app = express();
  app.disable('x-powered-by');

  app.post('/api/summary', express.json({ limit: '2mb' }), async (req, res) => {
    const transcript = readTranscript(req.body);

    // Если пользователь отменил запрос или закрыл вкладку, модель останавливаем тоже.
    const abort = new AbortController();
    res.on('close', () => abort.abort());

    try {
      res.json(await summarize(transcript, abort.signal));
    } catch (error) {
      if (!abort.signal.aborted) throw error;
    }
  });

  app.use('/api', () => {
    throw new AppError(404, 'not_found', 'Такого адреса нет.');
  });
  app.use('/api', handleError);

  return app;
}

function readTranscript(body: unknown): string {
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success || !parsed.data.transcript.trim()) {
    throw new AppError(400, 'empty_transcript', 'Введите текст встречи.');
  }
  if (parsed.data.transcript.length > MAX_TRANSCRIPT_LENGTH) throw tooLong();
  return parsed.data.transcript;
}

function tooLong() {
  const limit = MAX_TRANSCRIPT_LENGTH.toLocaleString('ru-RU');
  return new AppError(413, 'transcript_too_long', `Текст слишком длинный. Максимум ${limit} знаков.`);
}

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);

  const appError = toAppError(error);
  // Текст встречи в лог не пишем: в нём могут быть личные данные.
  if (appError.status >= 500) console.error(`[${appError.code}]`, appError.cause ?? appError);

  const body: ErrorResponse = { error: { code: appError.code, message: appError.message } };
  res.status(appError.status).json(body);
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  // Ошибки разбора тела запроса из express.json().
  const status = (error as { status?: unknown } | null)?.status;
  if (status === 413) return tooLong();
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return new AppError(status, 'bad_request', 'Не удалось прочитать запрос.', { cause: error });
  }
  return new AppError(500, 'internal', 'Что-то пошло не так на сервере. Попробуйте ещё раз.', {
    cause: error,
  });
}
