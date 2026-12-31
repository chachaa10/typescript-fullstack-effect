import { Effect } from "effect";
import sqlite from "@prisma/orm-sqlite/runtime";
import { contractFromJson } from "@prisma/orm-sqlite/static";
import { DatabaseError } from "../errors";
import type { CrudTable, DatabaseClient } from "../types";
import contractJson from "../contract.json" with { type: "json" };

/**
 * `never` keeps this adapter independent of the generated contract.d.ts, which
 * is emitted for the currently selected driver (SQLite or PostgreSQL 18).
 */
const contract = contractFromJson<never>(contractJson);

export const createClient = (path: string): Effect.Effect<DatabaseClient, DatabaseError> =>
  Effect.tryPromise({
    try: async () => {
      const db = sqlite({ contract, path });
      const tables = db.orm as Record<string, unknown>;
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
