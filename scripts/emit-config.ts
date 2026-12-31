import { writeFile } from "node:fs/promises";
import { FORMAT_IGNORES, LINT_IGNORES } from "../config/generated";

const lintConfig = {
  $schema: "./node_modules/oxlint/configuration_schema.json",
  plugins: ["typescript", "unicorn", "oxc", "import", "react", "jsx-a11y", "vitest"],
  jsPlugins: ["@shadcn/lint"],
  categories: { correctness: "error", suspicious: "error", perf: "warn" },
  rules: {
    "no-console": "error",
    "react/react-in-jsx-scope": "off",
    "import/no-unassigned-import": "off",
    "shadcn/no-arbitrary-values": "error",
    "shadcn/no-raw-colors": "error",
    "shadcn/no-inline-styles": "error",
    "shadcn/no-unknown-classes": "error",
    "shadcn/require-static-classes": "error",
    "shadcn/no-restyle": ["error", { allow: ["layout"] }],
  },
  env: { builtin: true, browser: true, node: true },
  ignorePatterns: LINT_IGNORES,
  overrides: [
    {
      files: ["src/frontend/shared/ui/**"],
      rules: {
        "shadcn/no-restyle": "off",
        "shadcn/no-arbitrary-values": "off",
        "shadcn/require-static-classes": "off",
      },
    },
    {
      files: ["scripts/**", "*.config.ts", "prisma.config.ts", "evlog.config.ts"],
      rules: { "no-console": "off" },
    },
  ],
};

const fmtConfig = {
  $schema: "./node_modules/oxfmt/configuration_schema.json",
  ignorePatterns: FORMAT_IGNORES,
};

await Promise.all([
  writeFile(".oxlintrc.json", `${JSON.stringify(lintConfig, null, 2)}\n`),
  writeFile(".oxfmtrc.json", `${JSON.stringify(fmtConfig, null, 2)}\n`),
]);

console.log("Emitted .oxlintrc.json and .oxfmtrc.json from config/generated.ts");
