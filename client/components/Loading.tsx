import { useEffect, useState } from 'react';

const USUAL_SECONDS = 40;

export function Loading({ onCancel }: { onCancel: () => void }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="loading">
      <p className="state-title">Ищем договорённости</p>
      <p className="muted loading-time">
        {seconds <= USUAL_SECONDS
          ? `Обычно это занимает до ${USUAL_SECONDS} секунд.`
          : 'Это дольше обычного, но запрос ещё выполняется.'}{' '}
        Прошло {seconds}&nbsp;с.
      </p>
      <div className="skeleton" aria-hidden="true">
        <i /> <i /> <i />
        <hr />
        <i /> <i /> <hr />
        <i /> <i />
      </div>
      <button type="button" className="button" onClick={onCancel}>
        Отменить
      </button>
    </div>
  );
}
