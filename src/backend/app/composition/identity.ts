import { Layer } from "effect";
import { authPortLayer, makeAuthHandlers, sessionServiceLayer } from "@identity/server";
import type { AppServicesShape } from "./base";

/** Identity domain group: Better Auth port + session service, requiring only BaseLayer. */
export const identityGroupLayer = Layer.mergeAll(
  authPortLayer,
  Layer.provide(sessionServiceLayer, authPortLayer),
);

export const identityHandlers = (services: AppServicesShape) => makeAuthHandlers(services.auth);
