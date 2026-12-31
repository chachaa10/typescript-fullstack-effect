import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { Effect } from "effect";
import { lazy, Suspense } from "react";
import { getAppServices } from "@backend/app/composition";

const HomePage = lazy(() => import("@pages/home").then((mod) => ({ default: mod.HomePage })));

const loadHome = createServerFn({ method: "GET" }).handler(async () => {
  const services = await getAppServices();
  return Effect.runPromise(
    Effect.gen(function* () {
      const session = yield* services.sessions.current(getRequestHeaders());
      const tasks = session
        ? yield* services.tasks.list(session.user.id)
        : yield* Effect.succeed([] as const);
      return { tasks, user: session?.user ?? null };
    }),
  );
});

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { readonly error?: string } =>
    typeof search.error === "string" ? { error: search.error } : {},
  loader: () => loadHome(),
  component: Home,
});

function Home() {
  const { tasks, user } = Route.useLoaderData();
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
      <HomePage tasks={tasks} user={user} />
    </Suspense>
  );
}
