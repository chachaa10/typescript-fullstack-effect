import { AuthStatus } from "@widgets/auth-status";
import { TaskBoard } from "@widgets/task-board";
import type { Task } from "@entities/task";
import type { AuthUser } from "@entities/user";

export function HomePage({
  tasks,
  user,
}: {
  readonly tasks: ReadonlyArray<Task>;
  readonly user: AuthUser | null;
}) {
  return (
    <>
      <AuthStatus user={user} />
      <TaskBoard user={user} initialTasks={tasks} />
    </>
  );
}
