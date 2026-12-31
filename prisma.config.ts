import {
  defineConfig as postgresConfig,
  postgres18,
  postgresDriver,
} from "@prisma/orm-postgres/config";
import { defineConfig as sqliteConfig, sqlite3_38, sqliteDriver } from "@prisma/orm-sqlite/config";
import { definePrismaConfig } from "prisma/config";

export type DatabaseDriver = "sqlite" | "postgres";

export const databaseDriver: DatabaseDriver =
  process.env["DATABASE_DRIVER"] === "postgres" ? "postgres" : "sqlite";

// Both drivers share one contract; required capabilities come from the selected driver config.
const contractPath = "./src/backend/platform/db/contract.prisma";
const connection =
  process.env["DATABASE_URL"] ??
  (databaseDriver === "postgres" ? "postgresql://app:app@localhost:5432/app" : "./data/app.db");

export default definePrismaConfig({
  orm:
    databaseDriver === "postgres"
      ? postgresConfig({
          contract: {
            path: contractPath,
            requiredCapabilities: [...postgres18, ...postgresDriver],
          },
          db: { connection },
        })
      : sqliteConfig({
          contract: {
            path: contractPath,
            requiredCapabilities: [...sqlite3_38, ...sqliteDriver],
          },
          db: { connection },
        }),
  skills: { check: false },
});
