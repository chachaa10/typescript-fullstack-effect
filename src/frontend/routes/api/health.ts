import { createFileRoute } from "@tanstack/react-router";
import { Effect } from "effect";
import { Env } from "@backend/platform/config/env";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: () =>
        Effect.runPromise(
          Effect.gen(function* () {
            const env = yield* Env;
            return Response.json({ ok: true, driver: env.DATABASE_DRIVER });
          }).pipe(Effect.provide(Env.layer)),
        ),
    },
  },
});
