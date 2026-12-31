import { Effect } from "effect";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import { DatabaseError } from "../errors";
import type { CrudTable, DatabaseClient } from "../types";
import contractJson from "../contract.json" with { type: "json" };

/** PostgreSQL 18 uses the `public` schema namespace in the Prisma 8 ORM API. */
const contract = contractFromJson<never>(contractJson);

export const createClient = (url: string): Effect.Effect<DatabaseClient, DatabaseError> =>
  Effect.tryPromise({
    try: async () => {
      const db = postgres({ contract, url });
      const tables = (db.orm as { public: Record<string, unknown> }).public;
      return {
        raw: db,
        table: <Row extends object, Create extends object, Update extends object>(model: string) =>
          Effect.try({
            try: () => {
              const table = tables[model];
              if (!table) throw new Error(`Unknown model "${model}" in database contract`);
              return table as CrudTable<Row, Create, Update>;
            },
            catch: (cause) => new DatabaseError({ cause }),
          }),
        close: () => db.close(),
      };
    },
    catch: (cause) => new DatabaseError({ cause }),
  });
