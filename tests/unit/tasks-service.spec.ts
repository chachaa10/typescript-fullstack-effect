import { Effect, Layer, Result } from "effect";
import type { Task, TaskDraft, TaskStatus } from "@shared/contracts/tasks";
import {
  TaskNotFoundError,
  TaskRepository,
  TaskValidationError,
  Tasks,
  type TaskRepositoryShape,
} from "@tasks/server";

const makeInMemoryRepository = (): TaskRepositoryShape => {
  const rows = new Map<string, Task & { readonly userId: string }>();
  let sequence = 0;
  return {
    findAll: (userId) => Effect.succeed([...rows.values()].filter((row) => row.userId === userId)),
    findById: (id, userId) => {
      const row = rows.get(id);
      return row?.userId === userId
        ? Effect.succeed(row)
        : Effect.fail(new TaskNotFoundError({ id }));
    },
    create: (draft: TaskDraft, userId) =>
      Effect.sync(() => {
        const id = `task-${++sequence}`;
        const task: Task & { readonly userId: string } = {
          id,
          title: draft.title,
          description: draft.description,
          status: "todo",
          userId,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        };
        rows.set(id, task);
        return task;
      }),
    updateStatus: (id, status: TaskStatus, userId) => {
      const row = rows.get(id);
      return row?.userId === userId
        ? Effect.sync(() => {
            const updated = { ...row, status };
            rows.set(id, updated);
            return updated;
          })
        : Effect.fail(new TaskNotFoundError({ id }));
    },
    delete: (id, userId) => {
      const row = rows.get(id);
      return row?.userId === userId
        ? Effect.sync(() => {
            rows.delete(id);
            return row;
          })
        : Effect.fail(new TaskNotFoundError({ id }));
    },
  };
};

const testLayer = Layer.provide(
  Tasks.layer,
  Layer.succeed(TaskRepository, makeInMemoryRepository()),
);

describe("Tasks application service", () => {
  it("creates, lists, updates and deletes a task", async () => {
    const program = Effect.gen(function* () {
      const tasks = yield* Tasks;
      const created = yield* tasks.create("user-1", {
        title: "Write docs",
        description: "Document decisions",
      });
      expect(created.status).toBe("todo");
      expect(yield* tasks.list("user-1")).toHaveLength(1);
      const updated = yield* tasks.updateStatus(created.id, "user-1", { status: "done" });
      expect(updated.status).toBe("done");
      yield* tasks.delete(created.id, "user-1");
      expect(yield* tasks.list("user-1")).toHaveLength(0);
    });
    await Effect.runPromise(program.pipe(Effect.provide(testLayer)));
  });

  it("scopes tasks to their owner", async () => {
    const program = Effect.gen(function* () {
      const tasks = yield* Tasks;
      const created = yield* tasks.create("user-1", { title: "Private task" });
      expect(yield* tasks.list("user-2")).toHaveLength(0);
      expect(Result.isFailure(yield* Effect.result(tasks.getById(created.id, "user-2")))).toBe(
        true,
      );
      expect(
        Result.isFailure(
          yield* Effect.result(tasks.updateStatus(created.id, "user-2", { status: "done" })),
        ),
      ).toBe(true);
      expect(Result.isFailure(yield* Effect.result(tasks.delete(created.id, "user-2")))).toBe(true);
      expect(yield* tasks.list("user-1")).toHaveLength(1);
    });
    await Effect.runPromise(program.pipe(Effect.provide(testLayer)));
  });

  it("rejects invalid input with a typed error", async () => {
    const program = Effect.gen(function* () {
      const tasks = yield* Tasks;
      return yield* Effect.result(tasks.create("user-1", { title: "" }));
    });
    const result = await Effect.runPromise(program.pipe(Effect.provide(testLayer)));
    expect(Result.isFailure(result)).toBe(true);
    expect(
      Result.match(result, { onSuccess: () => null, onFailure: (error) => error }),
    ).toBeInstanceOf(TaskValidationError);
  });

  it("fails with TaskNotFoundError for unknown ids", async () => {
    const program = Effect.gen(function* () {
      const tasks = yield* Tasks;
      return yield* Effect.result(tasks.getById("missing", "user-1"));
    });
    const result = await Effect.runPromise(program.pipe(Effect.provide(testLayer)));
    expect(Result.isFailure(result)).toBe(true);
    expect(
      Result.match(result, { onSuccess: () => null, onFailure: (error) => error }),
    ).toBeInstanceOf(TaskNotFoundError);
  });
});
