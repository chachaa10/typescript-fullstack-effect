import { Context, Data, type Effect } from "effect";
import type { AuthSession } from "@shared/contracts/identity";

export interface AuthPortShape {
  handler(request: Request): Promise<Response>;
  getSession(headers: Headers): Promise<AuthSession>;
}

/** Effect service tag for Better Auth; implemented in infrastructure. */
export class AuthPort extends Context.Service<AuthPort, AuthPortShape>()("identity/AuthPort") {}

export class UnauthorizedError extends Data.TaggedError("UnauthorizedError")<{
  readonly message: string;
}> {}

export interface SessionServiceShape {
  current(headers: Headers): Effect.Effect<AuthSession>;
  require(headers: Headers): Effect.Effect<NonNullable<AuthSession>, UnauthorizedError>;
}

export class SessionService extends Context.Service<SessionService, SessionServiceShape>()(
  "identity/SessionService",
) {}
