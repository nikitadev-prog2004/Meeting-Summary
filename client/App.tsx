import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ErrorNotice } from './components/ErrorNotice.tsx';
import { Loading } from './components/Loading.tsx';
import { SummaryResult } from './components/SummaryResult.tsx';
import { TranscriptForm } from './components/TranscriptForm.tsx';
import { TranscriptView } from './components/TranscriptView.tsx';
import { Welcome } from './components/Welcome.tsx';
import { assignMarkers } from './markers.ts';
import { plural } from './plural.ts';
import { useSummary, type SummaryState } from './useSummary.ts';
import { validateTranscript } from './validateTranscript.ts';

export function App() {
  const [draft, setDraft] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(true);
  /** Номер задачи, фраза которой выделена в тексте. */
  const [selectedTask, setSelectedTask] = useState<number | null>(null);
  const { state, submit, cancel } = useSummary();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLElement>(null);

  // Поле ввода после отправки исчезает, поэтому переводим фокус на результат.
  useEffect(() => {
    if (state.status === 'idle') return;
    resultRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [state.status]);

  function changeDraft(value: string) {
    setDraft(value);
    setInputError(null);
  }

  function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    const error = validateTranscript(draft);
    setInputError(error);
    if (error) {
      fieldRef.current?.focus();
      return;
    }
    send(draft);
  }

  function send(transcript: string) {
    setIsEditing(false);
    setSelectedTask(null);
    void submit(transcript);
  }

  function handleCancel() {
    cancel();
    setIsEditing(true);
  }

  function startNew() {
    changeDraft('');
    setIsEditing(true);
  }

  const showForm = isEditing || state.status === 'idle';
  const tasks = state.status === 'done' ? state.result.tasks : [];
  const markers = assignMarkers(tasks);

  return (
    <div className={showForm ? 'layout is-editing' : 'layout'}>
      <div className="desk">
        <h1 className="brand">Итоги встречи</h1>
        {showForm ? (
          <TranscriptForm
            fieldRef={fieldRef}
            value={draft}
            error={inputError}
            onChange={changeDraft}
            onSubmit={handleSubmit}
          />
        ) : (
          <TranscriptView
            transcript={state.transcript}
            quote={selectedTask === null ? null : (tasks[selectedTask]?.quote ?? null)}
            marker={selectedTask === null ? undefined : markers[selectedTask]}
            isReading={state.status === 'loading'}
            onEdit={state.status === 'loading' ? undefined : () => setIsEditing(true)}
          />
        )}
      </div>

      <main className="result" ref={resultRef} tabIndex={-1} aria-label="Результат">
        <p className="visually-hidden" role="status">
          {announcement(state)}
        </p>
        {showForm ? (
          <Welcome onReturn={state.status === 'done' ? () => setIsEditing(false) : undefined} />
        ) : state.status === 'loading' ? (
          <Loading onCancel={handleCancel} />
        ) : state.status === 'error' ? (
          <ErrorNotice message={state.message} onRetry={() => send(state.transcript)} />
        ) : (
          <SummaryResult
            result={state.result}
            markers={markers}
            selectedTask={selectedTask}
            onSelectTask={setSelectedTask}
            onStartNew={startNew}
          />
        )}
      </main>
    </div>
  );
}

/** Для программ чтения с экрана. Ошибку объявляет сам блок ошибки. */
function announcement(state: SummaryState) {
  if (state.status === 'loading') return 'Обрабатываем текст встречи';
  if (state.status !== 'done') return '';
  const { tasks } = state.result;
  return tasks.length
    ? `Резюме готово. ${plural(tasks.length, 'задача', 'задачи', 'задач')}`
    : 'Резюме готово. Задач нет';
}
