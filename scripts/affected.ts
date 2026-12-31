import { execFileSync, spawnSync } from "node:child_process";
import { extractGraph } from "archunit";

const base = process.env["AFFECTED_BASE"] ?? "origin/main";
const printOnly = process.argv.includes("--print");

const git = (args: string[]): string[] => {
  try {
    return execFileSync("git", args, { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim()
      .split("\n")
      .filter(Boolean);
  } catch {
    return [];
  }
};

const changed = new Set([
  ...git(["diff", "--name-only", `${base}...HEAD`]),
  ...git(["diff", "--name-only"]),
  ...git(["ls-files", "--others", "--exclude-standard"]),
]);

const edges = await extractGraph(undefined, { extendedDependencies: true });
const dependents = new Map<string, Set<string>>();
for (const edge of edges) {
  if (edge.external) continue;
  let sources = dependents.get(edge.target);
  if (!sources) dependents.set(edge.target, (sources = new Set()));
  sources.add(edge.source);
}

/** Reverse BFS from changed files to every test transitively depending on them. */
const queue = [...changed];
const visited = new Set<string>(changed);
const affected = new Set<string>();
while (queue.length > 0) {
  const file = queue.pop()!;
  if (/\.(?:test|spec)\.(?:ts|tsx)$/.test(file)) affected.add(file);
  for (const dependent of dependents.get(file) ?? []) {
    if (!visited.has(dependent)) {
      visited.add(dependent);
      queue.push(dependent);
    }
  }
}

// Architecture rules scan the whole graph, so they run whenever any source changes.
for (const file of ["tests/architecture.spec.ts", "tests/unit/tasks-service.spec.ts"]) {
  if (changed.size > 0) affected.add(file);
}

const tests = [...affected].toSorted();
if (printOnly) {
  console.log(tests.join("\n"));
} else if (tests.length > 0) {
  const result = spawnSync("bunx", ["vitest", "run", ...tests], { stdio: "inherit" });
  process.exit(result.status ?? 1);
} else {
  console.log("No affected tests");
}
