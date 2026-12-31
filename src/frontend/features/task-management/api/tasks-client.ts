import { taskSchema, type Task, type TaskDraft, type TaskStatus } from "@entities/task";
import { fetchJson } from "@frontend-shared/api/fetch-json";

export const tasksClient = {
  list: (): Promise<ReadonlyArray<Task>> => fetchJson("/api/tasks", taskSchema.array()),
  getById: (id: string): Promise<Task> => fetchJson(`/api/tasks/${id}`, taskSchema),
  create: (draft: TaskDraft): Promise<Task> =>
    fetchJson("/api/tasks", taskSchema, { method: "POST", body: JSON.stringify(draft) }),
  updateStatus: (id: string, status: TaskStatus): Promise<Task> =>
    fetchJson(`/api/tasks/${id}`, taskSchema, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  delete: (id: string): Promise<Task> =>
    fetchJson(`/api/tasks/${id}`, taskSchema, { method: "DELETE" }),
};
