# TanStack Start Modular Monolith

A typed full-stack starter built as a modular monolith: an **Effect-TS backend**, a
**Feature-Sliced Design frontend**, and **client-safe Zod contracts** in one TypeScript codebase.

## What's included

- **Effect 4 server** — domain, ports, application, infrastructure, and HTTP API layers per bounded
  context; hierarchical lazy composition with request-scoped services.
- **TanStack Start / Router / Query** — file-based routes, lazy route pages, typed client fetching.
- **Prisma 8 dual-driver persistence** — SQLite by default, PostgreSQL 18 opt-in, behind one generic
  `DatabaseClient` table port.
- **Auth & observability** — Better Auth, Varlock typed configuration, evlog wide events and error logs.
- **UI** — shadcn/ui (Base UI) and Tailwind CSS v4; add primitives with `bun run ui:add <name>`.
- **Enforced boundaries** — 14 fixed-count ArchUnit rules over a cached dependency graph
  (O(files + edges)), plus oxlint, oxfmt, Stylelint, `@shadcn/lint`, and incremental typechecking.

## Layout

```text
src/
  backend/   Effect-only server code, platform adapters, and composition roots
  frontend/  FSD layers: app → routes → pages → widgets → features → entities → shared
  shared/    Client-safe Zod DTOs and ID helpers (Effect- and Prisma-free)
tests/       Unit, architecture, and Playwright e2e suites
```

Only `src/frontend/routes/**` references `@backend/*`; client and server communicate through
Zod-validated HTTP.

## Requirements

- Bun >= 1.3.3 and Node >= 22.18.0.
- SQLite needs no extra services; PostgreSQL 18 runs via Docker Compose.

## Quick start

```bash
git clone https://github.com/chachaa10/typescript-fullstack-effect.git my-app
cd my-app
bun install
bun run env:codegen && bun run db:emit && bun run db:init
bun run dev
```

Open `http://localhost:3000`. Configuration is declared in `.env.schema`; override local secrets in
`.env.local`. Replace the development `BETTER_AUTH_SECRET` before deploying.

Signing up sends a verification email to [Mailpit](http://localhost:8025) (SMTP on port `1025`);
open the link there to verify the address, or use the "Resend verification email" banner.

In development, every HTTP request and response is appended as JSON Lines to
`data/dev-requests.log` (gitignored) so agents and CLI tools can inspect traffic.

## Common tasks

| Task                                 | Command or guide                               |
| ------------------------------------ | ---------------------------------------------- |
| Add a bounded context                | `bun run new:module <name>`                    |
| Switch SQLite ↔ PostgreSQL 18        | [docs/DATABASE_SWAP.md](docs/DATABASE_SWAP.md) |
| Design intent and boundary rationale | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)   |
| Agent rules and task status          | [AGENTS.md](AGENTS.md), [TASK.md](TASK.md)     |

## Quality gates

```bash
bun run check         # config emit, format, lint, typecheck, unit + architecture tests
bun run verify        # check + DB/env codegen, build, bundle/cold-start budgets
bun run test:affected # tests transitively affected by changed files
bun run test:e2e      # Playwright e2e (starts the dev server automatically)
```

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs static checks, unit/architecture/database
tests, build and budgets, and Playwright e2e as parallel jobs. Export JUnit and Mermaid architecture
reports with `bun scripts/arch-report.ts`.

## Deployment

```bash
bun run build && bun run start
```

Or with Docker: `docker compose --profile app up --build -d`. Set `BETTER_AUTH_SECRET`,
`DATABASE_DRIVER`, and `DATABASE_URL` for the target environment.
