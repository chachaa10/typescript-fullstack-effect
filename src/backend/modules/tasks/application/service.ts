import { Context, Effect, Layer } from "effect";
import { logEffectError, withWideEventAnnotation } from "@backend/platform/logging/request-log";
import { TaskNotFoundError, TaskRepositoryError, TaskValidationError } from "../domain/errors";
import { taskDraftSchema, taskStatusUpdateSchema, type Task } from "@shared/contracts/tasks";
import { TaskRepository } from "../ports/task-repository";

export interface TasksShape {
  list(userId: string): Effect.Effect<ReadonlyArray<Task>, TaskRepositoryError>;
  getById(id: string, userId: string): Effect.Effect<Task, TaskNotFoundError | TaskRepositoryError>;
  create(
    userId: string,
    input: unknown,
  ): Effect.Effect<Task, TaskValidationError | TaskRepositoryError>;
  updateStatus(
    id: string,
    userId: string,
    input: unknown,
  ): Effect.Effect<Task, TaskValidationError | TaskNotFoundError | TaskRepositoryError>;
  delete(id: string, userId: string): Effect.Effect<Task, TaskNotFoundError | TaskRepositoryError>;
}

export class Tasks extends Context.Service<Tasks, TasksShape>()("tasks/Tasks") {
  static readonly layer = Layer.effect(
    Tasks,
    Effect.gen(function* () {
      const repo = yield* TaskRepository;

      return {
        list: (userId) => logEffectError(repo.findAll(userId)),
        getById: (id, userId) => logEffectError(repo.findById(id, userId)),

        create: (userId, input) =>
          logEffectError(
            Effect.gen(function* () {
              const parsed = taskDraftSchema.safeParse(input);
              if (!parsed.success) {
                return yield* Effect.fail(
                  new TaskValidationError({ issues: parsed.error.message }),
                );
              }
              const task = yield* repo.create(parsed.data, userId);
              return yield* withWideEventAnnotation(Effect.succeed(task), (created) => ({
                task: { id: created.id, action: "created" },
              }));
            }),
          ),

        updateStatus: (id, userId, input) =>
          logEffectError(
            Effect.gen(function* () {
              const parsed = taskStatusUpdateSchema.safeParse(input);
              if (!parsed.success) {
                return yield* Effect.fail(
                  new TaskValidationError({ issues: parsed.error.message }),
                );
              }
              const task = yield* repo.updateStatus(id, parsed.data.status, userId);
              return yield* withWideEventAnnotation(Effect.succeed(task), (updated) => ({
                task: { id: updated.id, status: updated.status },
              }));
            }),
          ),

        delete: (id, userId) =>
          logEffectError(
            Effect.gen(function* () {
              const task = yield* repo.delete(id, userId);
              return yield* withWideEventAnnotation(Effect.succeed(task), (deleted) => ({
                task: { id: deleted.id, action: "deleted" },
              }));
            }),
          ),
      };
    }),
  );
}
