import { useEffect, useState } from 'react';
import type { MeetingSummary } from '../../shared/contract.ts';
import { formatAsText } from '../formatAsText.ts';

const LABELS = {
  ready: 'Скопировать',
  copied: 'Скопировано',
  failed: 'Не удалось скопировать',
};

export function CopyButton({ result }: { result: MeetingSummary }) {
  const [status, setStatus] = useState<keyof typeof LABELS>('ready');

  useEffect(() => {
    if (status === 'ready') return;
    const timer = setTimeout(() => setStatus('ready'), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(formatAsText(result));
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <button type="button" className="button primary" onClick={copy} aria-live="polite">
      {LABELS[status]}
    </button>
  );
}
