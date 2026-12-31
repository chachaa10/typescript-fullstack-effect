import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const gzipSize = (paths: readonly string[]): number =>
  paths.reduce((total, path) => total + gzipSync(readFileSync(path)).length, 0);

const jsFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return jsFiles(path);
    return entry.name.endsWith(".js") ? [path] : [];
  });

const serverGzip = gzipSize(["dist/server/server.js"]);
const clientGzip = gzipSize(jsFiles("dist/client"));

const start = performance.now();
execFileSync(
  "./node_modules/.bin/varlock",
  [
    "run",
    "--",
    "bun",
    "-e",
    'const {getAppServices} = await import("./src/backend/app/composition.ts"); await getAppServices();',
  ],
  { stdio: "pipe" },
);
const coldStartMs = performance.now() - start;

const budgets = [
  { name: "server entry gzip", actual: serverGzip, limit: 50 * 1024 },
  { name: "client JS gzip", actual: clientGzip, limit: 250 * 1024 },
  { name: "service graph cold start", actual: Math.round(coldStartMs), limit: 3_000 },
];

for (const budget of budgets) {
  const unit = budget.name.includes("start") ? "ms" : "B";
  console.log(`${budget.name}: ${budget.actual}${unit} / ${budget.limit}${unit}`);
}

const exceeded = budgets.filter((budget) => budget.actual > budget.limit);
if (exceeded.length > 0) {
  console.error(`Budget exceeded: ${exceeded.map((b) => b.name).join(", ")}`);
  process.exit(1);
}
