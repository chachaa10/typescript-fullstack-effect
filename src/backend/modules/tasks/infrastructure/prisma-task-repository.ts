import { Effect, Layer, Schedule } from "effect";
import { Database, type CrudTable } from "@backend/platform/db";
import {
  taskStatusSchema,
  type Task,
  type TaskDraft,
  type TaskStatus,
} from "@shared/contracts/tasks";
import { TaskNotFoundError, TaskRepositoryError } from "../domain/errors";
import { TaskRepository } from "../ports/task-repository";

/** Row shapes belong to the module, not the shared platform port. */
interface TaskRow {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly status: string;
  readonly userId: string;
  readonly createdAt: unknown;
  readonly updatedAt: unknown;
}
interface TaskCreateRow {
  readonly title: string;
  readonly description?: string | null;
  readonly status?: string;
  readonly userId: string;
}
interface TaskUpdateRow {
  readonly status?: string;
  readonly updatedAt?: Date;
}
type TaskTable = CrudTable<TaskRow, TaskCreateRow, TaskUpdateRow>;

const transientRetry = Schedule.exponential("50 millis").pipe(
  Schedule.upTo({ times: 2, duration: "500 millis" }),
);

const toTimestamp = (value: unknown): string =>
  value instanceof Date ? value.toISOString() : String(value);

const toTask = (row: TaskRow): Task => ({
  id: row.id,
  title: row.title,
  description: row.description ?? undefined,
  status: taskStatusSchema.safeParse(row.status).data ?? "todo",
  createdAt: toTimestamp(row.createdAt),
  updatedAt: toTimestamp(row.updatedAt),
});

const attempt = <A>(
  run: (table: TaskTable) => Promise<A>,
  table: TaskTable,
): Effect.Effect<A, TaskRepositoryError> =>
  Effect.retry(
    Effect.tryPromise({
      try: () => run(table),
      catch: (cause) => new TaskRepositoryError({ cause }),
    }),
    transientRetry,
  );

export const layer = Layer.effect(
  TaskRepository,
  Effect.gen(function* () {
    const db = yield* Database;
    const table = yield* db.table<TaskRow, TaskCreateRow, TaskUpdateRow>("Task");

    return {
      findAll: (userId) =>
        attempt((t) => t.where({ userId }).all(), table).pipe(
          Effect.map((rows) => rows.map(toTask)),
        ),

      findById: (id, userId) =>
        Effect.flatMap(
          attempt((t) => t.where({ id, userId }).first(), table),
          (row) => (row ? Effect.succeed(toTask(row)) : Effect.fail(new TaskNotFoundError({ id }))),
        ),

      create: (draft: TaskDraft, userId) =>
        attempt(
          (t) =>
            t.create({
              title: draft.title,
              description: draft.description ?? null,
              status: "todo",
              userId,
            }),
          table,
        ).pipe(Effect.map(toTask)),

      updateStatus: (id, status: TaskStatus, userId) =>
        Effect.flatMap(
          attempt(
            (t) => t.where({ id, userId }).updateFirst({ status, updatedAt: new Date() }),
            table,
          ),
          (row) => (row ? Effect.succeed(toTask(row)) : Effect.fail(new TaskNotFoundError({ id }))),
        ),

      delete: (id, userId) =>
        Effect.flatMap(
          attempt((t) => t.where({ id, userId }).deleteFirst(), table),
          (row) => (row ? Effect.succeed(toTask(row)) : Effect.fail(new TaskNotFoundError({ id }))),
        ),
    };
  }),
);
