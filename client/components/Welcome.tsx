import { markerStyle } from '../markers.ts';

/** Первый экран: объясняет на примере, что произойдёт с текстом. */
export function Welcome({ onReturn }: { onReturn?: () => void }) {
  return (
    <div className="welcome">
      <p className="welcome-title">Кто&nbsp;и&nbsp;что обещал на&nbsp;встрече</p>
      <p className="lead">
        Вставьте расшифровку, и вы получите краткое резюме и список задач. Ответственных и сроки
        покажем, только если их назвали.
      </p>

      {onReturn ? (
        <button type="button" className="button" onClick={onReturn}>
          Вернуться к готовому резюме
        </button>
      ) : (
        <figure>
          <blockquote>
            Договорились выпустить первую версию в&nbsp;пятницу.{' '}
            <mark style={markerStyle(1)}>Аня подготовит макет</mark>,{' '}
            <mark style={markerStyle(2)}>Борис проверит форму</mark>.
          </blockquote>
          <figcaption>
            <span>
              <mark style={markerStyle(1)}>Аня</mark> Подготовить макет
            </span>
            <span>
              <mark style={markerStyle(2)}>Борис</mark> Проверить форму
            </span>
          </figcaption>
        </figure>
      )}
    </div>
  );
}
