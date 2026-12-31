import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { createMiddleware } from "@tanstack/react-start";
import type { ReactNode } from "react";
import { handleEvlogError, withWideEvent } from "@backend/platform/logging/request-log";
import "@app/styles.css";

const wideEventMiddleware = createMiddleware().server(async ({ request, pathname, next }) =>
  withWideEvent({ method: request.method, path: pathname, request }, () => next()),
);

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Modular Monolith Starter" },
    ],
  }),
  server: {
    middleware: [
      wideEventMiddleware,
      createMiddleware().server(async ({ next }) => handleEvlogError(() => next())),
    ],
  },
  component: RootComponent,
});

function RootComponent() {
  return (
    <RootDocument>
      <Outlet />
    </RootDocument>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-svh bg-background text-foreground antialiased">
        <header className="border-b">
          <div className="mx-auto max-w-3xl px-4 py-4">
            <h1 className="text-lg font-semibold tracking-tight">Modular Monolith Starter</h1>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-8">{children}</main>
        <Scripts />
      </body>
    </html>
  );
}
