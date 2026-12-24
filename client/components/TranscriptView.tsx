import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { annotate } from '../annotate.ts';
import { jumpTo } from '../jumpTo.ts';

type Props = {
  transcript: string;
  /** Фраза выбранной задачи. */
  quote: string | null;
  /** Цвет маркера, то есть цвет ответственного. */
  marker?: CSSProperties;
  isReading: boolean;
  onEdit?: () => void;
};

export function TranscriptView({ transcript, quote, marker, isReading, onEdit }: Props) {
  const quoteRef = useRef<HTMLElement>(null);
  const fragments = useMemo(() => annotate(transcript, quote), [transcript, quote]);

  useEffect(() => {
    if (quote) jumpTo(quoteRef.current);
  }, [quote]);

  return (
    <section className="sheet" aria-labelledby="transcript-title">
      <div className="sheet-head">
        <h2 id="transcript-title">Текст встречи</h2>
        {onEdit && (
          <button type="button" className="link" onClick={onEdit}>
            Изменить текст
          </button>
        )}
      </div>

      <div className={isReading ? 'transcript is-reading' : 'transcript'} tabIndex={0}>
        <p>
          {fragments.map(({ kind, text }, index) => {
            if (kind === 'speaker') return <b key={index}>{text}</b>;
            if (kind === 'quote') {
              // key по тексту: у каждой новой фразы маркер проводится заново.
              return (
                <mark key={text} ref={quoteRef} style={marker}>
                  {text}
                </mark>
              );
            }
            return text;
          })}
        </p>
      </div>
    </section>
  );
}
