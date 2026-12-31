import "@tanstack/react-start/server-only";

/** Server-only public API for the tasks backend module. */
export { Tasks, type TasksShape } from "./application/service";
export { TaskNotFoundError, TaskRepositoryError, TaskValidationError } from "./domain/errors";
export { TaskRepository, type TaskRepositoryShape } from "./ports/task-repository";
export { layer as taskRepositoryLayer } from "./infrastructure/prisma-task-repository";
export { makeTaskHandlers } from "./api/handlers";
