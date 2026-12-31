import { readFileSync } from "node:fs";
import { resolve } from "node:path";

type Alias = { readonly find: string | RegExp; readonly replacement: string };

/** Derives Vitest aliases from tsconfig paths so module aliases have one source of truth. */
export const tsconfigAliases = (root = process.cwd()): Alias[] => {
  const tsconfig = JSON.parse(readFileSync(resolve(root, "tsconfig.json"), "utf-8")) as {
    compilerOptions: { paths: Record<string, string[]> };
  };
  const paths = Object.entries(tsconfig.compilerOptions.paths);
  const exact: Alias[] = [];
  const wildcard: Alias[] = [];

  for (const [key, targets] of paths) {
    const target = targets[0];
    if (!target) continue;
    if (key.includes("*") && target.includes("*")) {
      wildcard.push({
        find: new RegExp(
          `^${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\*/g, "(.*)")}$`,
        ),
        replacement: resolve(root, target).replace(/\*$/, "$1"),
      });
    } else {
      exact.push({ find: key, replacement: resolve(root, target) });
    }
  }

  return [...exact, ...wildcard];
};
