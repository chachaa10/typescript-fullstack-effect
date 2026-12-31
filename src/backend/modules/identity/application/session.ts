import { Effect, Layer } from "effect";
import { AuthPort, SessionService, UnauthorizedError } from "../ports/auth-port";

export const layer = Layer.effect(
  SessionService,
  Effect.gen(function* () {
    const auth = yield* AuthPort;
    return {
      current: (headers: Headers) => Effect.promise(() => auth.getSession(headers)),
      require: (headers: Headers) =>
        Effect.gen(function* () {
          const session = yield* Effect.promise(() => auth.getSession(headers));
          if (!session) {
            return yield* Effect.fail(
              new UnauthorizedError({ message: "Authentication required" }),
            );
          }
          return session;
        }),
    };
  }),
);
