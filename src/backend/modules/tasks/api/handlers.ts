import { Effect } from "effect";
import { UnauthorizedError, type SessionServiceShape } from "@identity/server";
import { readJson, respond, runHttp, type HttpErrorSpec } from "@backend/platform/http";
import type { TasksShape } from "../application/service";
import { TaskNotFoundError, TaskValidationError } from "../domain/errors";

const errorMap = (error: unknown): HttpErrorSpec | undefined => {
  if (error instanceof UnauthorizedError) {
    return {
      status: 401,
      message: "Sign in required",
      why: error.message,
      fix: "Sign in and try again",
    };
  }
  if (error instanceof TaskNotFoundError) {
    return {
      status: 404,
      message: "Task not found",
      why: `No task with id ${error.id}`,
      fix: "Check the task id and try again",
    };
  }
  if (error instanceof TaskValidationError) {
    return {
      status: 400,
      message: "Invalid task input",
      why: error.issues,
      fix: "Correct the request body and try again",
    };
  }
  return undefined;
};

/** Framework-agnostic HTTP handlers; every operation is scoped to the authenticated user. */
export const makeTaskHandlers = (tasks: TasksShape, sessions: SessionServiceShape) => {
  const requireUser = (request: Request) =>
    Effect.map(sessions.require(request.headers), (session) => session.user.id);

  return {
    list: (request: Request) =>
      runHttp(
        Effect.flatMap(requireUser(request), (userId) => tasks.list(userId)),
        errorMap,
      ).then((data) => respond(data)),
    getById: (id: string, request: Request) =>
      runHttp(
        Effect.flatMap(requireUser(request), (userId) => tasks.getById(id, userId)),
        errorMap,
      ).then((data) => respond(data)),
    create: (request: Request) =>
      runHttp(
        Effect.flatMap(requireUser(request), (userId) =>
          Effect.flatMap(readJson(request), (body) => tasks.create(userId, body)),
        ),
        errorMap,
      ).then((data) => respond(data, 201)),
    updateStatus: (id: string, request: Request) =>
      runHttp(
        Effect.flatMap(requireUser(request), (userId) =>
          Effect.flatMap(readJson(request), (body) => tasks.updateStatus(id, userId, body)),
        ),
        errorMap,
      ).then((data) => respond(data)),
    delete: (id: string, request: Request) =>
      runHttp(
        Effect.flatMap(requireUser(request), (userId) => tasks.delete(id, userId)),
        errorMap,
      ).then((data) => respond(data)),
  };
};
