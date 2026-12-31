import { Layer } from "effect";
import { Tasks, makeTaskHandlers, taskRepositoryLayer } from "@tasks/server";
import type { AppServicesShape } from "./base";

/** Tasks domain group: repository + application service, requiring only BaseLayer. */
export const tasksGroupLayer = Layer.provide(Tasks.layer, taskRepositoryLayer);

export const tasksHandlers = (services: AppServicesShape) =>
  makeTaskHandlers(services.tasks, services.sessions);
