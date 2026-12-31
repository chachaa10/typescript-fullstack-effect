import { GENERATED_FILES } from "../config/generated.ts";
import {
  fsdLocation,
  findCycles,
  loadSnapshot,
  moduleLocation,
  type Snapshot,
} from "./architecture/snapshot.ts";

const hasImport = (content: string, patterns: readonly RegExp[]): boolean =>
  patterns.some((pattern) => pattern.test(content));

const usesEffect = (content: string): boolean =>
  /(?:from\s+["']effect(?:\/[^"']*)?["']|import\s*\(\s*["']effect["']\s*\)|\bEffect\.)/.test(
    content,
  );

const countLinesOfCode = (content: string): number =>
  content.split("\n").filter((line) => {
    const trimmed = line.trim();
    return (
      trimmed.length > 0 &&
      !trimmed.startsWith("//") &&
      !trimmed.startsWith("/*") &&
      !trimmed.startsWith("*")
    );
  }).length;

const countImports = (content: string): number =>
  (content.match(/^\s*import\s+(?:["']|(?:type\s+)?[*{A-Za-z_$])/gm) ?? []).length;

const FSD_FORBIDDEN: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["shared", ["app", "pages", "widgets", "features", "entities"]],
  ["entities", ["app", "pages", "widgets", "features"]],
  ["features", ["app", "pages", "widgets"]],
  ["widgets", ["app", "pages"]],
  ["pages", ["app"]],
  ["routes", ["widgets", "features", "entities", "shared"]],
];
const fsdForbidden = new Map(FSD_FORBIDDEN);
const sealedFsdLayers = new Set(["features", "widgets", "entities", "pages"]);

const BACKEND_FORBIDDEN: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["domain", ["application", "infrastructure", "api", "ports"]],
  ["ports", ["infrastructure", "application"]],
  ["application", ["infrastructure", "api"]],
  ["infrastructure", ["api"]],
];
const backendForbidden = new Map(BACKEND_FORBIDDEN);

let snapshot: Snapshot;

beforeAll(async () => {
  snapshot = await loadSnapshot();
});

const filesIn = (prefix: string, except: readonly RegExp[] = []) =>
  snapshot.files.filter(
    (file) => file.path.startsWith(prefix) && !except.some((pattern) => pattern.test(file.path)),
  );

const violations = (
  items: readonly string[],
  expectation: string,
  reason: string,
): readonly string[] => {
  return items.map((item) => `${expectation} — because ${reason}: ${item}`);
};

describe("frontend / backend separation", () => {
  it("keeps the backend free of React, shadcn and every frontend FSD layer", () => {
    const found = filesIn("src/backend/")
      .filter((file) =>
        hasImport(file.content, [
          /@frontend\//,
          /@app\//,
          /@pages\//,
          /@widgets\//,
          /@features\//,
          /@entities\//,
          /@shared-ui\//,
          /@\/shared\/ui\//,
          /from ["']react(["'/]|=)/,
          /from ["']@tanstack\/react/,
          /from ["']@base-ui\//,
        ]),
      )
      .map((file) => file.path);
    expect(
      violations(
        found,
        "Backend code must not import React, shadcn or frontend FSD layers",
        "the backend is a server-only modular monolith",
      ),
    ).toEqual([]);
  });

  it("confines backend imports in the frontend to the route boundary", () => {
    const found = filesIn("src/frontend/", [/^src\/frontend\/routes\//])
      .filter((file) =>
        hasImport(file.content, [
          /@backend\//,
          /from ["']effect(?:\/[^"']*)?["']/,
          /from ["']@prisma\//,
          /from ["']better-auth/,
          /from ["']node:/,
        ]),
      )
      .map((file) => file.path);
    expect(
      violations(
        found,
        "Only src/frontend/routes may reference backend services; FSD layers use HTTP contracts",
        "frontend FSD layers must stay client-safe and backend-agnostic",
      ),
    ).toEqual([]);
  });

  it("keeps the shared kernel client-safe and independent of both halves", () => {
    const edges = snapshot.edges
      .filter(
        (edge) =>
          !edge.external &&
          edge.source.startsWith("src/shared/") &&
          edge.target.startsWith("src/backend/"),
      )
      .map((edge) => `${edge.source} -> ${edge.target}`);
    const libs = filesIn("src/shared/")
      .filter((file) =>
        hasImport(file.content, [/from ["']effect(?:\/[^"']*)?["']/, /from ["']@prisma\//]),
      )
      .map((file) => file.path);
    expect(
      violations(
        [...edges, ...libs],
        "Shared contracts must stay Effect-free, Prisma-free and independent of backend modules",
        "Zod contracts are consumed by both the browser and the server",
      ),
    ).toEqual([]);
  });

  it("keeps shadcn UI primitives independent of FSD slices and backend", () => {
    const found = filesIn("src/frontend/shared/ui/")
      .filter((file) =>
        hasImport(file.content, [
          /@backend\//,
          /@app\//,
          /@pages\//,
          /@widgets\//,
          /@features\//,
          /@entities\//,
          /from ["']effect/,
          /from ["']@tanstack\/react-start/,
        ]),
      )
      .map((file) => file.path);
    expect(
      violations(
        found,
        "Design-system primitives must stay client-safe and slice-agnostic",
        "shadcn primitives are reusable by every FSD slice",
      ),
    ).toEqual([]);
  });
});

describe("Feature-Sliced Design (frontend)", () => {
  it("enforces FSD direction across every layer in one pass", () => {
    const found: string[] = [];
    for (const edge of snapshot.edges) {
      if (edge.external) continue;
      const source = fsdLocation(edge.source);
      const target = fsdLocation(edge.target);
      if (!source || !target) continue;
      if (fsdForbidden.get(source.layer)?.includes(target.layer)) {
        found.push(`${edge.source} -> ${edge.target}`);
      }
    }
    expect(
      violations(
        found,
        "Lower FSD layers must not depend on higher layers",
        "FSD direction keeps dependencies acyclic",
      ),
    ).toEqual([]);
  });

  it("forbids cross-slice imports inside every FSD layer", () => {
    const found: string[] = [];
    for (const edge of snapshot.edges) {
      if (edge.external) continue;
      const source = fsdLocation(edge.source);
      const target = fsdLocation(edge.target);
      if (!source || !target || source.layer !== target.layer) continue;
      if (!sealedFsdLayers.has(source.layer)) continue;
      if (source.slice !== target.slice) found.push(`${edge.source} -> ${edge.target}`);
    }
    expect(
      violations(
        found,
        "Slices on the same FSD layer must not import each other",
        "FSD slices are isolated",
      ),
    ).toEqual([]);
  });

  it("seals the public API of every FSD slice and backend module", () => {
    const found: string[] = [];
    for (const edge of snapshot.edges) {
      if (edge.external) continue;
      const targetModule = moduleLocation(edge.target);
      if (targetModule) {
        const prefix = `src/backend/modules/${targetModule.name}/`;
        if (!edge.source.startsWith(prefix) && edge.target !== `${prefix}index.ts`) {
          found.push(`${edge.source} -> ${edge.target}`);
        }
        continue;
      }
      const targetSlice = fsdLocation(edge.target);
      if (!targetSlice || !sealedFsdLayers.has(targetSlice.layer)) continue;
      const prefix = `src/frontend/${targetSlice.layer}/${targetSlice.slice}/`;
      if (!edge.source.startsWith(prefix) && edge.target !== `${prefix}index.ts`) {
        found.push(`${edge.source} -> ${edge.target}`);
      }
    }
    expect(
      violations(
        found,
        "Slices and backend modules communicate only through their index.ts public API",
        "public APIs keep internal refactoring contained",
      ),
    ).toEqual([]);
  });
});

describe("backend modular monolith", () => {
  it("keeps production code free of circular dependencies", () => {
    expect(
      violations(
        findCycles(snapshot.edges).map((cycle) => cycle.join(" -> ")),
        "Production code must be cycle-free",
        "cycles turn a modular monolith into a distributed big ball of mud",
      ),
    ).toEqual([]);
  });

  it("keeps backend layers independent of outer layers", () => {
    const found: string[] = [];
    for (const edge of snapshot.edges) {
      if (edge.external) continue;
      const source = moduleLocation(edge.source);
      const target = moduleLocation(edge.target);
      if (!source || !target || source.name !== target.name) continue;
      if (backendForbidden.get(source.sublayer)?.includes(target.sublayer)) {
        found.push(`${edge.source} -> ${edge.target}`);
      }
    }
    expect(
      violations(
        found,
        "domain/ports/application/infrastructure/api dependencies must point inward",
        "use cases depend on ports, not adapters or transport",
      ),
    ).toEqual([]);
  });

  it("confines Prisma runtime imports to the backend platform and infrastructure", () => {
    const found = filesIn("src/", [
      /^src\/backend\/platform\/db\//,
      /^src\/backend\/modules\/[^/]+\/infrastructure\//,
    ])
      .filter((file) => /@prisma\/orm-(sqlite|postgres|better-auth)/.test(file.content))
      .map((file) => file.path);
    expect(
      violations(
        found,
        "Prisma runtime imports belong behind the platform database boundary",
        "the persistence library must not leak into domain, application, or frontend",
      ),
    ).toEqual([]);
  });

  it("confines layer composition to the composition root", () => {
    const found = filesIn("src/", [
      /^src\/backend\/app\/composition(\.ts|\/)/,
      /\.test\.ts$/,
      ...GENERATED_FILES.map((file) => new RegExp(`^${file}$`)),
    ])
      .filter((file) => /Layer\.(provide|provideMerge|mergeAll)\s*\(/.test(file.content))
      .map((file) => file.path);
    expect(
      violations(
        found,
        "Effect layer wiring belongs under src/backend/app/composition/",
        "one composition root keeps the dependency graph inspectable",
      ),
    ).toEqual([]);
  });
});

describe("Effect-TS enforcement", () => {
  it("requires Effect-TS in every backend file", () => {
    const found = filesIn("src/backend/", [/^src\/backend\/modules\/[^/]+\/index\.ts$/])
      .filter((file) => !usesEffect(file.content))
      .map((file) => file.path);
    expect(
      violations(
        found,
        "Backend files must use Effect-TS for typed errors and DI",
        "server code must compose typed errors and dependencies with Effect",
      ),
    ).toEqual([]);
  });

  it("requires Effect-TS in API route adapters and route server functions", () => {
    const found = filesIn("src/frontend/routes/")
      .filter(
        (file) =>
          /createServerFn|server:\s*\{\s*handlers/.test(file.content) && !usesEffect(file.content),
      )
      .map((file) => file.path);
    expect(
      violations(
        found,
        "Route server code must delegate to Effect-TS services",
        "route handlers must use typed Effect services from the backend composition root",
      ),
    ).toEqual([]);
  });
});

describe("design health limits for large-scale growth", () => {
  it("caps file size and imports per file in one pass", () => {
    const tooLarge: string[] = [];
    const tooCoupled: string[] = [];
    for (const file of snapshot.files) {
      if (countLinesOfCode(file.content) >= 500) tooLarge.push(file.path);
      if (countImports(file.content) >= 35) tooCoupled.push(file.path);
    }
    expect(
      violations(
        tooLarge,
        "Files must stay below 500 lines of code",
        "keeps modules navigable at scale",
      ),
    ).toEqual([]);
    expect(
      violations(tooCoupled, "Files must stay below 35 imports", "limits coupling between modules"),
    ).toEqual([]);
  });
});
