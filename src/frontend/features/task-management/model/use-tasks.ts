import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { taskDraftSchema, type Task, type TaskDraft, type TaskStatus } from "@entities/task";
import { queryKeys } from "@frontend-shared/api/query-keys";
import { tasksClient } from "../api/tasks-client";

export function useTasks(userId: string, initialTasks?: ReadonlyArray<Task>) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.tasks.all(userId);
  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const tasks = useQuery({
    queryKey,
    queryFn: () => tasksClient.list(),
    initialData: initialTasks,
  });

  const create = useMutation({
    mutationFn: (draft: TaskDraft) => tasksClient.create(taskDraftSchema.parse(draft)),
    onSuccess: invalidate,
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      tasksClient.updateStatus(id, status),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => tasksClient.delete(id),
    onSuccess: invalidate,
  });

  return { tasks, create, updateStatus, remove };
}
