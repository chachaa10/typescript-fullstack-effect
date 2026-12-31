import { createRouter } from "@tanstack/react-router";
import { AppProviders } from "./providers";
import { routeTree } from "../routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    Wrap: ({ children }) => <AppProviders>{children}</AppProviders>,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
