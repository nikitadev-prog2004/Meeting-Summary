import { MAX_TRANSCRIPT_LENGTH } from '../shared/limits.ts';
import { plural } from './plural.ts';

/** Возвращает текст ошибки или null, если текст можно отправлять. */
export function validateTranscript(transcript: string): string | null {
  if (!transcript.trim()) return 'Введите текст встречи, чтобы получить резюме.';

  const excess = transcript.length - MAX_TRANSCRIPT_LENGTH;
  if (excess > 0) {
    return `Текст слишком длинный. Сократите его на ${plural(excess, 'знак', 'знака', 'знаков')}.`;
  }
  return null;
}
