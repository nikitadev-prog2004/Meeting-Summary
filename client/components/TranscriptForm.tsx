import type { FormEvent, KeyboardEvent, Ref } from 'react';
import { EXAMPLE_TRANSCRIPT } from '../example.ts';
import { plural } from '../plural.ts';

type Props = {
  fieldRef: Ref<HTMLTextAreaElement>;
  value: string;
  error: string | null;
  onChange: (value: string) => void;
  onSubmit: (event?: FormEvent) => void;
};

export function TranscriptForm({ fieldRef, value, error, onChange, onSubmit }: Props) {
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) onSubmit();
  }

  return (
    <form className="sheet" onSubmit={onSubmit} noValidate>
      <div className="sheet-head">
        <label htmlFor="transcript">Текст встречи</label>
        {value ? (
          <span className="muted">{plural(value.length, 'знак', 'знака', 'знаков')}</span>
        ) : (
          <button type="button" className="link" onClick={() => onChange(EXAMPLE_TRANSCRIPT)}>
            Подставить пример
          </button>
        )}
      </div>

      <textarea
        id="transcript"
        ref={fieldRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Вставьте сюда расшифровку разговора"
        aria-invalid={error !== null}
        aria-describedby={error ? 'transcript-error' : undefined}
      />

      <div className="sheet-foot">
        {error && (
          <p id="transcript-error" className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="button primary">
          Составить резюме
        </button>
        <span className="muted shortcut">Ctrl + Enter</span>
      </div>
    </form>
  );
}
