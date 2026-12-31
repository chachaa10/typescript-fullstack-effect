import { Effect } from "effect";
import { getAppServices, identityHandlers, tasksHandlers } from "./composition";

/** Lazily wired HTTP handlers; one registry per domain group. */
export const taskHandlersEffect = Effect.suspend(() =>
  Effect.promise(() => getAppServices().then(tasksHandlers)),
);
export const authHandlersEffect = Effect.suspend(() =>
  Effect.promise(() => getAppServices().then(identityHandlers)),
);
export const httpHandlers = { tasks: taskHandlersEffect, auth: authHandlersEffect };
