import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const LoginPage = lazy(() => import("@pages/login").then((mod) => ({ default: mod.LoginPage })));

export const Route = createFileRoute("/login")({
  component: () => (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
      <LoginPage />
    </Suspense>
  ),
});
