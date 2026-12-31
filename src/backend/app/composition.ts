import { Effect, Layer } from "effect";
import { AuthPort, SessionService } from "@identity/server";
import { Tasks } from "@tasks/server";
import {
  AppServices,
  BaseLayer,
  RequestBaseLayer,
  type AppServicesShape,
} from "./composition/base";
import { identityGroupLayer, identityHandlers } from "./composition/identity";
import { tasksGroupLayer, tasksHandlers } from "./composition/tasks";

/** Domain groups are assembled once; groups own their own layers and handler adapters. */
const DomainLayer = Layer.mergeAll(tasksGroupLayer, identityGroupLayer);
const AppServicesLayer = Layer.provide(
  Layer.effect(
    AppServices,
    Effect.gen(function* () {
      return {
        tasks: yield* Tasks,
        auth: yield* AuthPort,
        sessions: yield* SessionService,
      };
    }),
  ),
  DomainLayer,
);

/** Process-wide layer: one database client and one service graph per server. */
export const AppLayer = Layer.provideMerge(AppServicesLayer, BaseLayer);
/** Request-scoped layer: fresh database client released when the request scope closes. */
export const RequestAppLayer = Layer.provideMerge(AppServicesLayer, RequestBaseLayer);

export { identityHandlers, tasksHandlers };
export type { AppServices, AppServicesShape };

/** Builds a fresh service graph from the given layer (used by tests and scoped requests). */
export const createAppServices = (
  layer: Layer.Layer<AppServices, unknown, never> = AppLayer,
): Promise<AppServicesShape> =>
  Effect.runPromise(
    Effect.gen(function* () {
      return yield* AppServices;
    }).pipe(Effect.provide(layer)),
  );

let instance: Promise<AppServicesShape> | undefined;

/** Lazily builds one service graph per server process, on first use. */
export const getAppServices = (): Promise<AppServicesShape> => (instance ??= createAppServices());

/** Runs an Effect with a request-scoped database client and fresh service graph. */
export const runWithRequestServices = <A, E>(
  effect: Effect.Effect<A, E, AppServices>,
): Promise<A> => Effect.runPromise(Effect.scoped(effect.pipe(Effect.provide(RequestAppLayer))));
