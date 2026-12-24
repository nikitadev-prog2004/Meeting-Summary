import { useEffect, useRef, useState } from 'react';
import type { MeetingSummary } from '../shared/contract.ts';
import { RequestError, requestSummary } from './api.ts';

export type SummaryState =
  | { status: 'idle' }
  /** transcript хранит отправленный текст: поле ввода после этого могли изменить. */
  | { status: 'loading'; transcript: string }
  | { status: 'error'; message: string; transcript: string }
  | { status: 'done'; result: MeetingSummary; transcript: string };

export function useSummary() {
  const [state, setState] = useState<SummaryState>({ status: 'idle' });
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  async function submit(transcript: string) {
    activeRequest.current?.abort();
    const request = new AbortController();
    activeRequest.current = request;
    setState({ status: 'loading', transcript });

    let next: SummaryState;
    try {
      const result = await requestSummary(transcript, request.signal);
      next = { status: 'done', result, transcript };
    } catch (error) {
      const message =
        error instanceof RequestError ? error.message : 'Что-то пошло не так. Попробуйте ещё раз.';
      next = { status: 'error', message, transcript };
    }
    // Ответ отменённого запроса не должен затирать новое состояние.
    if (!request.signal.aborted) setState(next);
  }

  function cancel() {
    activeRequest.current?.abort();
    setState({ status: 'idle' });
  }

  return { state, submit, cancel };
}
