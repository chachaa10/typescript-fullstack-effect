import { Effect } from "effect";
import { runHttp } from "@backend/platform/http";
import type { AuthPortShape } from "../ports/auth-port";

/** Mounts Better Auth's GET/POST handler. */
export const makeAuthHandlers = (auth: AuthPortShape) => ({
  GET: (request: Request) => runHttp(Effect.promise(() => auth.handler(request))),
  POST: (request: Request) => runHttp(Effect.promise(() => auth.handler(request))),
});
