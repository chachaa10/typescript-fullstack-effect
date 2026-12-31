import { createFileRoute } from "@tanstack/react-router";
import { Effect } from "effect";
import { taskHandlersEffect } from "@backend/app/handlers";

export const Route = createFileRoute("/api/tasks/")({
  server: {
    handlers: {
      GET: ({ request }) =>
        Effect.runPromise(
          Effect.flatMap(taskHandlersEffect, (tasks) => Effect.promise(() => tasks.list(request))),
        ),
      POST: ({ request }) =>
        Effect.runPromise(
          Effect.flatMap(taskHandlersEffect, (tasks) =>
            Effect.promise(() => tasks.create(request)),
          ),
        ),
    },
  },
});
