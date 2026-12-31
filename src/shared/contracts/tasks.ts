import { z } from "zod";

/** Client-safe task contract shared by the frontend and backend. */
export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const taskDraftSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(2000).optional(),
});
export type TaskDraft = z.infer<typeof taskDraftSchema>;

export const taskStatusUpdateSchema = z.object({
  status: taskStatusSchema,
});
export type TaskStatusUpdate = z.infer<typeof taskStatusUpdateSchema>;

export const taskSchema = taskDraftSchema.extend({
  id: z.string().min(1),
  status: taskStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Task = z.infer<typeof taskSchema>;
