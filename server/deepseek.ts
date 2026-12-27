import OpenAI from 'openai';
import { createSummarizer } from './summarize.ts';

/** Настройки модели берутся из переменных окружения. Без ключа возвращает null. */
export function createDeepSeekSummarizer() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return null;

  // DeepSeek поддерживает протокол OpenAI, поэтому подходит официальный SDK OpenAI.
  const client = new OpenAI({ apiKey, baseURL: 'https://api.deepseek.com', maxRetries: 1 });
  return createSummarizer(client, process.env.DEEPSEEK_MODEL || 'deepseek-v4-pro');
}
