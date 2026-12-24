import { z } from 'zod';

/** Общий контракт клиента и сервера. По этой же схеме сервер проверяет ответ модели. */

export const taskSchema = z.object({
  title: z.string().trim().min(1),
  /** null, если ответственного не назвали. */
  assignee: z.string().nullable(),
  /** null, если срок этой задачи не назвали. */
  deadline: z.string().nullable(),
  /** Дословный фрагмент текста, из которого следует задача. */
  quote: z.string().nullable(),
});

export const meetingSummarySchema = z.object({
  summary: z.string().trim().min(1),
  tasks: z.array(taskSchema),
});

export type Task = z.infer<typeof taskSchema>;
export type MeetingSummary = z.infer<typeof meetingSummarySchema>;

export type ErrorResponse = { error: { code: string; message: string } };
