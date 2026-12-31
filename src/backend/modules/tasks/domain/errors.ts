import { Data } from "effect";

export class TaskNotFoundError extends Data.TaggedError("TaskNotFoundError")<{
  readonly id: string;
}> {}

export class TaskValidationError extends Data.TaggedError("TaskValidationError")<{
  readonly issues: string;
}> {}

export class TaskRepositoryError extends Data.TaggedError("TaskRepositoryError")<{
  readonly cause: unknown;
}> {}
