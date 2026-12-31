import { Data } from "effect";

/** Base error for expected application failures; unexpected failures stay defects. */
export class AppError extends Data.TaggedError("AppError")<{
  readonly message: string;
  readonly status: number;
  readonly why?: string;
  readonly fix?: string;
}> {}
