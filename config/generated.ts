/** Single source of truth for generated files excluded from lint, format and architecture checks. */
export const GENERATED_FILES = [
  "src/frontend/routeTree.gen.ts",
  "src/backend/platform/config/env.generated.ts",
  "src/backend/platform/db/contract.d.ts",
  "src/backend/platform/db/contract.json",
] as const;

export const FORMAT_IGNORES = [
  ...GENERATED_FILES,
  ".output/**",
  "src/frontend/shared/ui/**",
] as const;

export const LINT_IGNORES = [...GENERATED_FILES, ".output/**"] as const;
