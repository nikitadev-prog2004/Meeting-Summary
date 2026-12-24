import type { CSSProperties } from 'react';
import type { Task } from '../shared/contract.ts';

/** Столько цветов --marker-N описано в styles.css. */
const MARKER_COUNT = 6;

/** Стиль с цветом маркера для каждой задачи. У одного человека цвет всегда один и тот же. */
export function assignMarkers(tasks: Task[]): CSSProperties[] {
  const people = [...new Set(tasks.map((task) => task.assignee).filter((name) => name !== null))];
  return tasks.map(({ assignee }) =>
    assignee === null
      ? markerStyle('none')
      : markerStyle((people.indexOf(assignee) % MARKER_COUNT) + 1),
  );
}

export function markerStyle(marker: number | 'none') {
  return { '--marker': `var(--marker-${marker})` } as CSSProperties;
}
