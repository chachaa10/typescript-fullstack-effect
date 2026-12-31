import { useState, useSyncExternalStore } from "react";
import { NEXT_STATUS, taskDraftSchema, type Task } from "@entities/task";
import { TaskBadge } from "@entities/task";
import type { AuthUser } from "@entities/user";
import { useTasks } from "@features/task-management";
import { Button } from "@shared-ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@shared-ui/card";
import { Input } from "@shared-ui/input";

export function TaskBoard({
  user,
  initialTasks,
}: {
  readonly user: AuthUser | null;
  readonly initialTasks?: ReadonlyArray<Task>;
}) {
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  return (
    <section aria-label="Tasks" data-hydrated={hydrated ? "true" : "false"}>
      {user ? (
        <TaskList userId={user.id} initialTasks={initialTasks} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Tasks</h2>
            </CardTitle>
            <CardDescription>Sign in to view and manage your tasks.</CardDescription>
          </CardHeader>
        </Card>
      )}
    </section>
  );
}

function TaskList({
  userId,
  initialTasks,
}: {
  readonly userId: string;
  readonly initialTasks?: ReadonlyArray<Task>;
}) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { tasks, create, updateStatus, remove } = useTasks(userId, initialTasks);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsed = taskDraftSchema.safeParse({ title });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid title");
      return;
    }
    create.mutate(parsed.data, {
      onSuccess: () => setTitle(""),
      onError: (cause) => setError(cause.message),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Tasks</h2>
        </CardTitle>
        <CardDescription>Track work across the modular monolith.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="flex items-center gap-2">
          <label htmlFor="task-title" className="text-sm font-medium">
            New task
          </label>
          <Input
            id="task-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs doing?"
          />
          <Button type="submit" disabled={create.isPending}>
            Add
          </Button>
        </form>
        {error && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <ul className="mt-4 space-y-2">
          {tasks.data?.map((task) => (
            <li
              key={task.id}
              className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <span>{task.title}</span>
                <TaskBadge status={task.status} />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    updateStatus.mutate({ id: task.id, status: NEXT_STATUS[task.status] })
                  }
                >
                  Advance
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => remove.mutate(task.id)}
                >
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {tasks.data?.length === 0 && (
          <p className="mt-4 text-sm text-muted-foreground">No tasks yet. Add one above.</p>
        )}
      </CardContent>
    </Card>
  );
}
