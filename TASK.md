# Task Status

Status: completed (2026-12-31)

## Outcome

Separated Effect backend, FSD frontend, and Zod contracts; Prisma 8 dual SQLite / PostgreSQL behind
one generic `DatabaseClient` port; hierarchical lazy/request-scoped composition; platform
HTTP/Effect and logging adapters; 14 fixed-count O(N+E) ArchUnit rules with a cached graph snapshot;
parallel CI, affected tests, and bundle/cold-start budgets. At 509k LOC / 179 modules, the arch
suite runs 14 rules in ~10.8s (was 400 rules in ~121s).

## Decisions

- Boundaries are executable (`tests/architecture.spec.ts`), not prose; fix code on failure.
- Effect stays server-side; client uses TanStack Query + Zod-validated HTTP.

## Verification

`bun run verify`, `vp:check`, `test:e2e`, `test:affected`, `budget`, and
`bun scripts/arch-report.ts` pass; SQLite and PostgreSQL 18 CRUD, Better Auth, and evlog verified.

## Logout fix

Status: completed (2026-12-31)

Signed-out by GET via an anchor to `/api/auth/sign-out` (Better Auth only accepts POST, so it
returned 404 and left the session alive), and the auth status did not refresh afterwards. Now
`AuthStatus` uses `useSignOut` → `authClient.signOut()` (POST via `fetchJson`), disables the
button while pending, shows errors, and invalidates the router to reload the session. Added e2e
regression test `tests/e2e/auth.spec.ts`. Verified: `bun run verify` and `bun run test:e2e`.

## Email verification

Status: completed (2026-12-31)

Enabled Better Auth email verification (`sendOnSignUp`, `autoSignInAfterVerification`) over an SMTP
`Mailer` platform service backed by Mailpit in `docker-compose.yml` (SMTP 1025, Web UI/API 8025).
Added `SMTP_HOST`, `SMTP_PORT`, `EMAIL_FROM`, `MAILPIT_URL` to `.env.schema`, `mail:up` script, CI
Mailpit service, unverified/resend banner in `AuthStatus`, verification error display on `/`, and
e2e tests reading Mailpit's HTTP API. Sessions are still created before verification; verification
is surfaced in the UI rather than blocking sign-in. Verified: `bun run verify`, `bun run test:e2e`.

## Identity cleanup

Status: completed (2026-12-31)

Removed unused `AuthPort.signOut` and `makeAuthHandlers.getSession` helpers. HTTP sign-out and
session reads use Better Auth's handler and `SessionService` instead. Verified: `bun run check`.

## Private tasks

Status: completed (2026-12-31)

Tasks were global, so signed-out visitors saw every task on `/` and could read and mutate them via
`/api/tasks`. Added `Task.userId` (FK to `User`, cascading delete) to the shared DB contract, widened
`CrudTable.where` to filter on row fields, and scoped every repository, service, and HTTP handler
operation to the authenticated user via `SessionService.require` (401 when signed out, 404 for
another user's task). The home loader loads only the current user's tasks; `TaskBoard` shows a
sign-in prompt when signed out, TanStack Query keys are scoped by user id, and sign-out clears the
tasks cache. Added unit and e2e regression tests for signed-out access and cross-user isolation.
Existing local SQLite tasks were backfilled to their owner and the db contract signature updated.
Verified: `bun run verify`, `bun run vp:check`, `bun run test:e2e`, `bun run db:verify`.

## Dev HTTP tracing

Status: completed (2026-12-31)

`withWideEvent` in `src/backend/platform/logging/request-log.ts` now attaches the full request
(method, path with query, headers, parsed JSON or text body) and response (status, headers, parsed
JSON or text body) to every evlog wide event when `import.meta.env.DEV` is true; bodies are capped
at 32 KB and non-textual content types are noted instead of decoded. `src/frontend/routes/__root.tsx`
passes the request to the wide-event middleware and wraps error handling so thrown error responses
are logged too. Production builds strip the tracing branch. A dev-only evlog drain also appends each wide event
as one JSON line to `data/dev-requests.log` (gitignored, rotated at 5 MB) so agents can read
request/response traffic from disk. Added unit tests in `tests/unit/request-log.spec.ts`. Documented
the log path in `README.md`. Verified: `bun run verify`, `bun run test:e2e`.
