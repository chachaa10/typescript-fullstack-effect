# Agent Instructions

**Boundaries** are executable in `tests/architecture.spec.ts` (14 fixed-count rules over one cached
graph/AST snapshot in `tests/architecture/snapshot.ts`): `src/backend/` is Effect-only server code,
`src/frontend/` is client FSD (`app → routes → pages → widgets → features → entities → shared`),
`src/shared/` holds Zod contracts. Fix code to satisfy a failing rule; the rule is authoritative.

**Scaffold** with `bun run new:module <name>`; compose domain groups under
`src/backend/app/composition/`, assembled only in `src/backend/app/composition.ts`.

**Gates**: `bun run check` before finishing; `bun run lint` for UI changes; `bun run ui:add <name>`
for primitives. Generated configs come from `config/generated.ts` via `config:emit` (run by `check`).

**Pointers**: design intent → `docs/ARCHITECTURE.md`; SQLite ↔ PostgreSQL →
`docs/DATABASE_SWAP.md`; task status → `TASK.md`.
