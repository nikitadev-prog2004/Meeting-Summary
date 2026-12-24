export function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="error-notice" role="alert">
      <h2 className="state-title">Не получилось составить резюме</h2>
      <p>{message}</p>
      <p className="muted">Текст встречи сохранён, вставлять его заново не нужно.</p>
      <button type="button" className="button primary" onClick={onRetry}>
        Повторить
      </button>
    </div>
  );
}
