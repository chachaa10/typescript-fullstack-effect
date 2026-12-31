import type { Effect } from "effect";
import type { DatabaseError } from "./errors";

/**
 * Driver-agnostic table operations. Each module declares its own row types and
 * resolves a table by contract model name, so adding a model never changes platform code.
 */
export interface CrudTable<Row, Create, Update> {
  all(): Promise<ReadonlyArray<Row>>;
  whereUnique(where: { readonly id: string }): { first(): Promise<Row | null> };
  create(data: Create): Promise<Row>;
  where(where: Partial<Row>): {
    all(): Promise<ReadonlyArray<Row>>;
    first(): Promise<Row | null>;
    updateFirst(data: Update): Promise<Row | null>;
    deleteFirst(): Promise<Row | null>;
  };
}

/** Narrow structural interface implemented by both Prisma 8 runtime drivers. */
export interface DatabaseClient {
  /** Underlying driver-agnostic Prisma 8 client, for authenticated adapters (e.g. Better Auth). */
  readonly raw: unknown;
  /** Resolves a model's table port from the active database contract. */
  table<Row extends object, Create extends object, Update extends object>(
    model: string,
  ): Effect.Effect<CrudTable<Row, Create, Update>, DatabaseError>;
  close(): Promise<void>;
}

export interface DatabaseErrorShape {
  readonly cause: unknown;
}

/** Every database driver exposes an Effect-producing factory. */
export type DatabaseDriverFactory<E extends DatabaseErrorShape = DatabaseErrorShape> = (
  connection: string,
) => Effect.Effect<DatabaseClient, E>;
