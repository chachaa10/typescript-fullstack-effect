import { execFileSync } from "node:child_process";
import { access, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const name = process.argv[2];
if (!name || !/^[a-z][a-z0-9-]*$/.test(name)) {
  console.error("Usage: bun run new:module <kebab-case-name>");
  process.exit(1);
}

const backendDir = join(process.cwd(), "src/backend/modules", name);
try {
  await access(join(backendDir, "index.ts"));
  console.error(`Module "${name}" already exists`);
  process.exit(1);
} catch {
  // expected: new module
}

const pascal = name
  .split("-")
  .map((part) => part[0]!.toUpperCase() + part.slice(1))
  .join("");
const camel = pascal[0]!.toLowerCase() + pascal.slice(1);

const files: Record<string, string> = {
  [`src/shared/contracts/${name}.ts`]: `import { z } from "zod";

/** Client-safe ${name} contract shared by the frontend and backend. */
export const ${camel}DraftSchema = z.object({
  label: z.string().trim().min(1).max(200),
});
export type ${pascal}Draft = z.infer<typeof ${camel}DraftSchema>;

export const ${camel}Schema = ${camel}DraftSchema.extend({
  id: z.string().min(1),
  createdAt: z.string(),
});
export type ${pascal} = z.infer<typeof ${camel}Schema>;
`,
  [`src/backend/modules/${name}/domain/errors.ts`]: `import { Data } from "effect";

export class ${pascal}NotFoundError extends Data.TaggedError("${pascal}NotFoundError")<{
  readonly id: string;
}> {}

export class ${pascal}ValidationError extends Data.TaggedError("${pascal}ValidationError")<{
  readonly issues: string;
}> {}
`,
  [`src/backend/modules/${name}/ports/${camel}-repository.ts`]: `import { Context, type Effect } from "effect";
import type { ${pascal}, ${pascal}Draft } from "@shared/contracts/${name}";
import type { ${pascal}NotFoundError } from "../domain/errors";

export interface ${pascal}RepositoryShape {
  findAll(): Effect.Effect<ReadonlyArray<${pascal}>>;
  findById(id: string): Effect.Effect<${pascal}, ${pascal}NotFoundError>;
  create(draft: ${pascal}Draft): Effect.Effect<${pascal}>;
}

export class ${pascal}Repository extends Context.Service<
  ${pascal}Repository,
  ${pascal}RepositoryShape
>()("${name}/${pascal}Repository") {}
`,
  [`src/backend/modules/${name}/infrastructure/in-memory-${camel}-repository.ts`]: `import { Effect, Layer } from "effect";
import type { ${pascal}, ${pascal}Draft } from "@shared/contracts/${name}";
import { ${pascal}NotFoundError } from "../domain/errors";
import { ${pascal}Repository, type ${pascal}RepositoryShape } from "../ports/${camel}-repository";

/** Fresh isolated store per layer instance; swap for a Prisma adapter backed by Database.table(). */
const makeRepository = (): ${pascal}RepositoryShape => {
  const rows = new Map<string, ${pascal}>();
  return {
    findAll: () => Effect.succeed([...rows.values()]),
    findById: (id) =>
      rows.has(id)
        ? Effect.succeed(rows.get(id)!)
        : Effect.fail(new ${pascal}NotFoundError({ id })),
    create: (draft: ${pascal}Draft) =>
      Effect.sync(() => {
        const item: ${pascal} = {
          id: crypto.randomUUID(),
          label: draft.label,
          createdAt: new Date().toISOString(),
        };
        rows.set(item.id, item);
        return item;
      }),
  };
};

export const layer = Layer.effect(${pascal}Repository, Effect.sync(makeRepository));
export { makeRepository };
`,
  [`src/backend/modules/${name}/application/service.ts`]: `import { Context, Effect, Layer } from "effect";
import { logEffectError, withWideEventAnnotation } from "@backend/platform/logging/request-log";
import { ${camel}DraftSchema, type ${pascal} } from "@shared/contracts/${name}";
import { ${pascal}ValidationError } from "../domain/errors";
import { ${pascal}Repository } from "../ports/${camel}-repository";

export interface ${pascal}ServiceShape {
  list(): Effect.Effect<ReadonlyArray<${pascal}>>;
  create(input: unknown): Effect.Effect<${pascal}, ${pascal}ValidationError>;
}

export class ${pascal}Service extends Context.Service<
  ${pascal}Service,
  ${pascal}ServiceShape
>()("${name}/${pascal}Service") {
  static readonly live = Layer.effect(
    ${pascal}Service,
    Effect.gen(function* () {
      const repo = yield* ${pascal}Repository;
      return {
        list: () => logEffectError(repo.findAll()),
        create: (input) =>
          logEffectError(
            Effect.gen(function* () {
              const parsed = ${camel}DraftSchema.safeParse(input);
              if (!parsed.success) {
                return yield* Effect.fail(
                  new ${pascal}ValidationError({ issues: parsed.error.message }),
                );
              }
              const item = yield* repo.create(parsed.data);
              return yield* withWideEventAnnotation(Effect.succeed(item), (created) => ({
                ${name}: { id: created.id, action: "created" },
              }));
            }),
          ),
      };
    }),
  );
}
`,
  [`src/backend/modules/${name}/api/handlers.ts`]: `import { Effect } from "effect";
import { readJson, respond, runHttp, type HttpErrorSpec } from "@backend/platform/http";
import type { ${pascal}ServiceShape } from "../application/service";
import { ${pascal}ValidationError } from "../domain/errors";

const errorMap = (error: unknown): HttpErrorSpec | undefined =>
  error instanceof ${pascal}ValidationError
    ? {
        status: 400,
        message: "Invalid ${name} input",
        why: error.issues,
        fix: "Correct the request body and try again",
      }
    : undefined;

export const make${pascal}Handlers = (service: ${pascal}ServiceShape) => ({
  list: () => runHttp(service.list(), errorMap).then((data) => respond(data)),
  create: (request: Request) =>
    runHttp(Effect.flatMap(readJson(request), (body) => service.create(body)), errorMap).then(
      (data) => respond(data, 201),
    ),
});
`,
  [`src/backend/modules/${name}/index.ts`]: `import "@tanstack/react-start/server-only";

/** Server-only public API for the ${name} backend module. */
export { ${pascal}Service, type ${pascal}ServiceShape } from "./application/service";
export { ${pascal}NotFoundError, ${pascal}ValidationError } from "./domain/errors";
export { ${pascal}Repository } from "./ports/${camel}-repository";
export {
  layer as ${camel}RepositoryLayer,
  makeRepository as make${pascal}Repository,
} from "./infrastructure/in-memory-${camel}-repository";
export { make${pascal}Handlers } from "./api/handlers";
`,
  [`src/backend/modules/${name}/application/service.test.ts`]: `import { Effect, Layer } from "effect";
import { ${pascal}Service, make${pascal}Repository, ${pascal}Repository } from "../index";

const testLayer = Layer.provide(
  ${pascal}Service.live,
  Layer.succeed(${pascal}Repository, make${pascal}Repository()),
);

describe("${pascal} service", () => {
  it("creates and lists items in an isolated repository", async () => {
    const program = Effect.gen(function* () {
      const service = yield* ${pascal}Service;
      const created = yield* service.create({ label: "Sample" });
      expect(created.label).toBe("Sample");
      expect(yield* service.list()).toHaveLength(1);
    });
    await Effect.runPromise(program.pipe(Effect.provide(testLayer)));
  });
});
`,
  [`src/frontend/entities/${name}/model/${name}.ts`]: `export {
  ${camel}DraftSchema,
  ${camel}Schema,
  type ${pascal},
  type ${pascal}Draft,
} from "@shared/contracts/${name}";
`,
  [`src/frontend/entities/${name}/index.ts`]: `export * from "./model/${name}";
`,
  [`src/frontend/features/${name}/api/${camel}-client.ts`]: `import {
  ${camel}Schema,
  type ${pascal},
  type ${pascal}Draft,
} from "@entities/${name}";
import { fetchJson } from "@frontend-shared/api/fetch-json";

export const ${camel}Client = {
  list: (): Promise<ReadonlyArray<${pascal}>> => fetchJson("/api/${name}", ${camel}Schema.array()),
  create: (draft: ${pascal}Draft): Promise<${pascal}> =>
    fetchJson("/api/${name}", ${camel}Schema, { method: "POST", body: JSON.stringify(draft) }),
};
`,
  [`src/frontend/features/${name}/model/use-${name}.ts`]: `import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ${pascal}Draft } from "@entities/${name}";
import { ${camel}Client } from "../api/${camel}-client";

const keys = { all: ["${name}"] as const };

export function use${pascal}() {
  const queryClient = useQueryClient();
  const items = useQuery({ queryKey: keys.all, queryFn: () => ${camel}Client.list() });
  const create = useMutation({
    mutationFn: (draft: ${pascal}Draft) => ${camel}Client.create(draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  });
  return { items, create };
}

export { keys as ${camel}QueryKeys };
`,
  [`src/frontend/features/${name}/index.ts`]: `export { ${camel}Client } from "./api/${camel}-client";
export { use${pascal} } from "./model/use-${name}";
`,
  [`src/frontend/widgets/${name}/ui/${pascal}Panel.tsx`]: `import { use${pascal} } from "@features/${name}";
import { Card, CardContent, CardHeader, CardTitle } from "@shared-ui/card";

export function ${pascal}Panel() {
  const { items } = use${pascal}();
  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>${pascal}</h2></CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {items.data?.map((item) => (
            <li key={item.id} className="rounded-md border px-3 py-2">{item.label}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
`,
  [`src/frontend/widgets/${name}/index.ts`]: `export { ${pascal}Panel } from "./ui/${pascal}Panel";
`,
  [`src/frontend/pages/${name}/ui/${pascal}Page.tsx`]: `import { ${pascal}Panel } from "@widgets/${name}";

export function ${pascal}Page() {
  return <${pascal}Panel />;
}
`,
  [`src/frontend/pages/${name}/index.ts`]: `export { ${pascal}Page } from "./ui/${pascal}Page";
`,
};

await Promise.all(
  Object.entries(files).map(async ([relative, content]) => {
    const target = join(process.cwd(), relative);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }),
);

execFileSync("bunx", ["oxfmt", "--write", ...Object.keys(files)], { stdio: "inherit" });

console.log(`Created FSD slices and backend module for "${name}"`);
console.log("Next steps:");
console.log(
  "  1. Add its model to src/backend/platform/db/contract.prisma and run bun run db:emit && bun run db:update",
);
console.log("  2. Replace the in-memory repository with a Prisma adapter using Database.table()");
console.log(
  "  3. Register the module in its domain group under src/backend/app/composition/ and mount handlers in src/backend/app/handlers.ts",
);
console.log("  4. Render its FSD page lazily from a route and run bun run verify");
