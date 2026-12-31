import { createFileRoute } from "@tanstack/react-router";
import { Effect } from "effect";
import { authHandlersEffect } from "@backend/app/handlers";

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) =>
        Effect.runPromise(
          Effect.flatMap(authHandlersEffect, (auth) => Effect.promise(() => auth.GET(request))),
        ),
      POST: ({ request }) =>
        Effect.runPromise(
          Effect.flatMap(authHandlersEffect, (auth) => Effect.promise(() => auth.POST(request))),
        ),
    },
  },
});
