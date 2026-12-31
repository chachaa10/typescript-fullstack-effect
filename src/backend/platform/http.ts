import { Effect } from "effect";
import { createError, EvlogError } from "evlog";
import { AppError } from "./errors";

export interface HttpErrorSpec {
  readonly status: number;
  readonly message: string;
  readonly why?: string | undefined;
  readonly fix?: string | undefined;
}

/** Structured HTTP error shared by every module's transport adapter. */
export const httpError = (spec: HttpErrorSpec) => createError(spec);

export const toHttpError = (error: unknown): never => {
  if (EvlogError.isEvlogError(error)) throw error;
  if (error instanceof AppError) {
    throw httpError({
      status: error.status,
      message: error.message,
      why: error.why,
      fix: error.fix,
    });
  }
  throw httpError({
    status: 500,
    message: "Internal server error",
    why: error instanceof Error ? error.message : String(error),
  });
};

/** Parses a JSON request body with a structured 400 error on failure. */
export const readJson = (request: Request) =>
  Effect.tryPromise({
    try: () => request.json() as Promise<unknown>,
    catch: () =>
      httpError({ status: 400, message: "Invalid JSON body", fix: "Send a valid JSON object" }),
  });

/** Runs an Effect at the HTTP boundary, mapping typed domain errors via the module's error map. */
export const runHttp = <A, E>(
  effect: Effect.Effect<A, E>,
  mapError?: (error: E) => HttpErrorSpec | undefined,
): Promise<A> =>
  Effect.runPromise(
    effect.pipe(
      Effect.matchEffect({
        onSuccess: Effect.succeed,
        onFailure: (error) =>
          Effect.fail(
            httpError(
              mapError?.(error) ??
                (error instanceof AppError
                  ? {
                      status: error.status,
                      message: error.message,
                      why: error.why,
                      fix: error.fix,
                    }
                  : {
                      status: 500,
                      message: "Internal server error",
                      why: error instanceof Error ? error.message : String(error),
                    }),
            ),
          ),
      }),
    ),
  ).catch(toHttpError);

export const respond = (data: unknown, status = 200): Response => Response.json(data, { status });
