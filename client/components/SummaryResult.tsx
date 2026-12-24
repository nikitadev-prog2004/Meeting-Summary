import type { CSSProperties } from 'react';
import type { MeetingSummary, Task } from '../../shared/contract.ts';
import { plural } from '../plural.ts';
import { CopyButton } from './CopyButton.tsx';

type Props = {
  result: MeetingSummary;
  markers: CSSProperties[];
  selectedTask: number | null;
  onSelectTask: (task: number | null) => void;
  onStartNew: () => void;
};

export function SummaryResult({
  result,
  markers,
  selectedTask,
  onSelectTask,
  onStartNew,
}: Props) {
  const { summary, tasks } = result;
  const gaps = describeGaps(tasks);

  return (
    <>
      <div className="result-actions">
        <CopyButton result={result} />
        <button type="button" className="button" onClick={onStartNew}>
          Новая встреча
        </button>
      </div>

      <section aria-labelledby="summary-title">
        <h2 id="summary-title">Резюме встречи</h2>
        <p className="summary-text">{summary}</p>
      </section>

      <section aria-labelledby="tasks-title">
        <h2 id="tasks-title">Задачи</h2>
        {tasks.length > 0 ? (
          <ul className="tasks">
            {tasks.map((task, index) => (
              <TaskItem
                key={index}
                task={task}
                marker={markers[index]}
                isSelected={selectedTask === index}
                onToggle={() => onSelectTask(selectedTask === index ? null : index)}
              />
            ))}
          </ul>
        ) : (
          <p className="no-tasks">На этой встрече задачи не обсуждали.</p>
        )}
        {gaps && <p className="gaps">{gaps}</p>}
      </section>
    </>
  );
}

type TaskItemProps = {
  task: Task;
  marker?: CSSProperties;
  isSelected: boolean;
  onToggle: () => void;
};

function TaskItem({ task, marker, isSelected, onToggle }: TaskItemProps) {
  const { title, assignee, deadline, quote } = task;
  const action = isSelected ? 'Убрать выделение' : 'Показать в тексте';
  return (
    <li className={isSelected ? 'is-selected' : undefined} style={marker}>
      <p className="assignee">
        <mark>{assignee ? <b>{assignee}</b> : 'Не назначен'}</mark>
      </p>
      <p className="task-title">{title}</p>
      <p className={deadline ? 'deadline' : 'deadline muted'}>{deadline ?? 'Срок не назван'}</p>
      {quote && (
        <button
          type="button"
          className="link"
          aria-label={`${action}: ${title}`}
          onClick={onToggle}
        >
          {action}
        </button>
      )}
    </li>
  );
}

/** Подсказывает, о чём на встрече забыли договориться. */
function describeGaps(tasks: Task[]): string | null {
  const unassigned = tasks.filter((task) => !task.assignee).length;
  const undated = tasks.filter((task) => !task.deadline).length;
  const gaps = [
    unassigned && `кто отвечает за ${plural(unassigned, 'задачу', 'задачи', 'задач')}`,
    undated && `сроки для ${plural(undated, 'задачи', 'задач', 'задач')}`,
  ].filter(Boolean);
  return gaps.length ? `Стоит уточнить: ${gaps.join(' и ')}.` : null;
}
