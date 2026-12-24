import type { MeetingSummary, Task } from '../shared/contract.ts';

/** Текст для вставки в чат или письмо. */
export function formatAsText({ summary, tasks }: MeetingSummary): string {
  const list = tasks.length
    ? tasks.map(formatTask).join('\n')
    : 'На этой встрече задачи не обсуждали.';
  return `Резюме встречи\n${summary}\n\nЗадачи\n${list}`;
}

function formatTask({ title, assignee, deadline }: Task) {
  const who = assignee ? `${assignee}: ` : '';
  const when = deadline ? ` (срок: ${deadline})` : '';
  return `• ${who}${title}${when}`;
}
