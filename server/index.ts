import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import express from 'express';
import OpenAI from 'openai';
import { createApp } from './app.ts';
import { createSummarizer } from './summarize.ts';

const root = path.resolve(import.meta.dirname, '..');
const envFile = path.join(root, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const isDev = process.argv.includes('--dev');
const port = Number(process.env.PORT || 3000);
// По умолчанию сервер доступен только с этого компьютера: авторизации в приложении нет.
const host = process.env.HOST || '127.0.0.1';
const model = process.env.DEEPSEEK_MODEL || 'deepseek-v4-pro';
const apiKey = process.env.DEEPSEEK_API_KEY;

if (!apiKey) {
  console.error('Не задан DEEPSEEK_API_KEY. Впишите ключ в файл .env, образец в .env.example.');
  process.exit(1);
}

// DeepSeek поддерживает протокол OpenAI, поэтому подходит официальный SDK OpenAI.
const deepseek = new OpenAI({ apiKey, baseURL: 'https://api.deepseek.com', maxRetries: 1 });
const app = createApp(createSummarizer(deepseek, model));
const server = createServer(app);

if (isDev) {
  const { createServer: createVite } = await import('vite');
  const vite = await createVite({
    configFile: path.join(root, 'vite.config.ts'),
    server: { middlewareMode: true, hmr: { server } },
  });
  app.use(vite.middlewares);
} else {
  const dist = path.join(root, 'dist');
  if (!existsSync(dist)) {
    console.error('Сначала соберите клиент: npm run build');
    process.exit(1);
  }
  app.use(express.static(dist));
}

server.on('error', (error: NodeJS.ErrnoException) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? `Порт ${port} занят. Возможно, приложение уже запущено в другом окне: остановите его (Ctrl+C) или укажите другой порт в переменной PORT.`
      : error,
  );
  process.exit(1);
});
server.listen(port, host, () => console.log(`Приложение открыто на http://${host}:${port}`));
