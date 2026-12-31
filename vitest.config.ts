import { defineConfig } from "vitest/config";
import { tsconfigAliases } from "./config/aliases.ts";

// Aliases are derived from tsconfig.json so module registration has one source of truth.
export default defineConfig({
  resolve: { alias: tsconfigAliases() },
  test: {
    globals: true, // Required for ArchUnitTS' toPassAsync() matcher.
    testTimeout: 30_000, // ArchUnit graph extraction exceeds Vitest's 5s default at scale.
    environment: "node",
    include: ["tests/**/*.spec.ts", "src/**/*.test.ts"],
    exclude: ["tests/e2e/**", "node_modules/**", ".output/**", "dist/**"],
  },
});
