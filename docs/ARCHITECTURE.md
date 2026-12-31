# Architecture

Authoritative rules: `tests/architecture.spec.ts` (14 fixed-count O(files + edges) rules on one
cached graph/AST snapshot in `tests/architecture/snapshot.ts`). Commands and gates: `package.json`.

## Design intent

- **DB port**: `DatabaseClient.table<Row, Create, Update>(model)` in
  `src/backend/platform/db/types.ts` keeps platform code independent of models; row shapes and
  retry policies live in module infrastructure.
- **Composition**: domain groups under `src/backend/app/composition/` feed the `composition.ts`
  root. `getAppServices()` builds one lazy service graph; `RequestAppLayer` /
  `runWithRequestServices()` scope a database client to the request.
- **Platform**: `platform/http.ts` owns JSON parsing and structured errors;
  `platform/logging/request-log.ts` owns wide-event and error-logging combinators.
- **FSD**: `app → routes → pages → widgets → features → entities → shared`, `index.ts`-only public
  APIs, lazy route pages, `ApiError` + `query-keys` + `@shared/contracts/*`; only `routes/**`
  references `@backend/*`.
- **Config**: `config/generated.ts` holds generated-file exclusions; `config/aliases.ts` derives
  Vitest aliases from `tsconfig.json`, so `new:module` edits no config file.
