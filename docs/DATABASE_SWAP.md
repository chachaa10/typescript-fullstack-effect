# Switching Databases

Both drivers share `src/backend/platform/db/contract.prisma`; `prisma.config.ts` selects capabilities
by `DATABASE_DRIVER`. Generated artifacts are driver-specific — always re-run `db:emit` after switching.

SQLite (default): `DATABASE_DRIVER=sqlite DATABASE_URL=./data/app.db bun run db:emit && bun run db:init`

PostgreSQL 18: `docker compose --profile postgres up -d postgres`, then set `DATABASE_DRIVER=postgres
DATABASE_URL=postgresql://app:app@localhost:5433/app` and run `db:emit`, `db:init`, `db:verify`.

App code depends only on `DatabaseClient` in `src/backend/platform/db/types.ts`; no application or
frontend file imports `@prisma/orm-*`.
