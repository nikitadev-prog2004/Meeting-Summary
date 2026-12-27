import { createApp } from '../server/app.ts';
import { createDeepSeekSummarizer } from '../server/deepseek.ts';
import { AppError } from '../server/errors.ts';

// Точка входа для Vercel. Страницу он раздаёт сам, а этот файл запускает как функцию.
// На своём компьютере приложение запускает server/index.ts.
export default createApp(
  createDeepSeekSummarizer() ??
    (async () => {
      throw new AppError(
        500,
        'configuration',
        'Сервер не настроен: не задан ключ DEEPSEEK_API_KEY.',
      );
    }),
);
