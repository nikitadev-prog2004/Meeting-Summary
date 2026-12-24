import type { ErrorResponse, MeetingSummary } from '../shared/contract.ts';

/** Ошибка с текстом, который можно показать пользователю. */
export class RequestError extends Error {}

export async function requestSummary(
  transcript: string,
  signal: AbortSignal,
): Promise<MeetingSummary> {
  let response: Response;
  try {
    response = await fetch('/api/summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript }),
      signal,
    });
  } catch (cause) {
    throw new RequestError('Нет связи с сервером. Проверьте подключение и попробуйте ещё раз.', {
      cause,
    });
  }

  // Прокси перед сервером может вернуть HTML вместо JSON.
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const message = (body as Partial<ErrorResponse> | null)?.error?.message;
    throw new RequestError(message ?? 'Сервер ответил с ошибкой. Попробуйте ещё раз.');
  }
  return body as MeetingSummary;
}
