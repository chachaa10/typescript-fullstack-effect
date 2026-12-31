export {
  taskDraftSchema,
  taskSchema,
  taskStatusSchema,
  taskStatusUpdateSchema,
  type Task,
  type TaskDraft,
  type TaskStatus,
  type TaskStatusUpdate,
} from "@shared/contracts/tasks";
import type { TaskStatus } from "@shared/contracts/tasks";

/** Next status when a user advances a task in the UI. */
export const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: "in_progress",
  in_progress: "done",
  done: "todo",
};
