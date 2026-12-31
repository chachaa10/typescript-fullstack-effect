import "@tanstack/react-start/server-only";

/** Server-only public API for the identity backend module. */
export {
  AuthPort,
  type AuthPortShape,
  SessionService,
  type SessionServiceShape,
  UnauthorizedError,
} from "./ports/auth-port";
export { layer as authPortLayer } from "./infrastructure/better-auth";
export { layer as sessionServiceLayer } from "./application/session";
export { makeAuthHandlers } from "./api/handlers";
