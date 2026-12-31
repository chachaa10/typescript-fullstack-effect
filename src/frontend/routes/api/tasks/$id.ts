import { createFileRoute } from "@tanstack/react-router";
import { Effect } from "effect";
import { taskHandlersEffect } from "@backend/app/handlers";

export const Route = createFileRoute("/api/tasks/$id")({
  server: {
    handlers: {
      GET: ({ params, request }) =>
        Effect.runPromise(
          Effect.flatMap(taskHandlersEffect, (tasks) =>
            Effect.promise(() => tasks.getById(params.id, request)),
          ),
        ),
      PATCH: ({ params, request }) =>
        Effect.runPromise(
          Effect.flatMap(taskHandlersEffect, (tasks) =>
            Effect.promise(() => tasks.updateStatus(params.id, request)),
          ),
        ),
      DELETE: ({ params, request }) =>
        Effect.runPromise(
          Effect.flatMap(taskHandlersEffect, (tasks) =>
            Effect.promise(() => tasks.delete(params.id, request)),
          ),
        ),
    },
  },
});
