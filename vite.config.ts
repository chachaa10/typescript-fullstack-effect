import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { varlockVitePlugin } from "@varlock/vite-integration";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";
import tailwindcss from "@tailwindcss/vite";

import { FORMAT_IGNORES } from "./config/generated.ts";

export default defineConfig({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    varlockVitePlugin({ ssrInjectMode: "auto-load" }),
    tanstackStart({
      srcDirectory: "src/frontend",
      start: { entry: "app/start.ts" },
      router: {
        entry: "app/router.tsx",
        generatedRouteTree: "routeTree.gen.ts",
      },
    }),
    // React's plugin must come after Start's plugin.
    viteReact(),
  ],
  // Vite+ unified toolchain config (vp check / vp fmt / vp lint).
  fmt: { ignorePatterns: [...FORMAT_IGNORES] },
});
