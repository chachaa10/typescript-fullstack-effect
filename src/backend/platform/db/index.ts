import { Context, Effect, Layer, Redacted } from "effect";
import { Env } from "../config/env";
import { DatabaseError } from "./errors";
import type { DatabaseClient } from "./types";

export { DatabaseError } from "./errors";
export type { CrudTable, DatabaseClient } from "./types";
export type DatabaseDriver = "sqlite" | "postgres";

const openDatabase = Effect.gen(function* () {
  const env = yield* Env;
  return yield* createDatabase(env.DATABASE_DRIVER, Redacted.value(env.DATABASE_URL));
});

const acquireScopedDatabase = Effect.gen(function* () {
  const env = yield* Env;
  const client = yield* createDatabase(env.DATABASE_DRIVER, Redacted.value(env.DATABASE_URL));
  return yield* Effect.acquireRelease(Effect.succeed(client), (open) =>
    Effect.promise(() => open.close()),
  );
});

/** Shared database client for the lifetime of the server process. */
export class Database extends Context.Service<Database, DatabaseClient>()("platform/Database") {
  static readonly layer = Layer.effect(Database, openDatabase);
  /** Scoped client for per-request transactions and isolated tests. */
  static readonly requestLayer = Layer.effect(Database, acquireScopedDatabase);
}

export const createDatabase = (
  driver: DatabaseDriver,
  connection: string,
): Effect.Effect<DatabaseClient, DatabaseError> =>
  Effect.gen(function* () {
    const mod =
      driver === "postgres"
        ? yield* Effect.promise(() => import("./drivers/postgres"))
        : yield* Effect.promise(() => import("./drivers/sqlite"));
    return yield* mod.createClient(connection);
  });
