import { Context, type Effect } from "effect";
import type { TaskNotFoundError, TaskRepositoryError } from "../domain/errors";
import type { Task, TaskDraft, TaskStatus } from "@shared/contracts/tasks";

export interface TaskRepositoryShape {
  findAll(userId: string): Effect.Effect<ReadonlyArray<Task>, TaskRepositoryError>;
  findById(
    id: string,
    userId: string,
  ): Effect.Effect<Task, TaskNotFoundError | TaskRepositoryError>;
  create(draft: TaskDraft, userId: string): Effect.Effect<Task, TaskRepositoryError>;
  updateStatus(
    id: string,
    status: TaskStatus,
    userId: string,
  ): Effect.Effect<Task, TaskNotFoundError | TaskRepositoryError>;
  delete(id: string, userId: string): Effect.Effect<Task, TaskNotFoundError | TaskRepositoryError>;
}

export class TaskRepository extends Context.Service<TaskRepository, TaskRepositoryShape>()(
  "tasks/TaskRepository",
) {}
