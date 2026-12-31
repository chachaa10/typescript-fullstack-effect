import { Context, Layer } from "effect";
import { Database } from "@backend/platform/db";
import { Env } from "@backend/platform/config/env";
import { Mailer } from "@backend/platform/mail";
import type { AuthPortShape, SessionServiceShape } from "@identity/server";
import type { TasksShape } from "@tasks/server";

/** Shared platform services provided once to every domain group. */
export const BaseLayer = Layer.provideMerge(
  Layer.mergeAll(Database.layer, Mailer.layer),
  Env.layer,
);
export const RequestBaseLayer = Layer.provideMerge(
  Layer.mergeAll(Database.requestLayer, Mailer.layer),
  Env.layer,
);

export interface AppServicesShape {
  readonly tasks: TasksShape;
  readonly auth: AuthPortShape;
  readonly sessions: SessionServiceShape;
}

/** Single service graph tag for the assembled application. */
export class AppServices extends Context.Service<AppServices, AppServicesShape>()(
  "app/AppServices",
) {}
