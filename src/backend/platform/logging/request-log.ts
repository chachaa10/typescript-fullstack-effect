import { AsyncLocalStorage } from "node:async_hooks";
import { Effect } from "effect";
import {
  createError,
  createRequestLogger,
  EvlogError,
  initLogger,
  toLoggerConfig,
  type RequestLogger,
  type WideEvent,
} from "evlog";
import evlogConfig from "../../../../evlog.config";

const MAX_DEV_LOG_BYTES = 5 * 1024 * 1024;

/** Dev-only JSON-lines HTTP trace file, gitignored under `data/`. */
export const devLogPath = (): string => "data/dev-requests.log";

const appendDevLog = async (event: WideEvent): Promise<void> => {
  const { appendFile, mkdir, stat, writeFile } = await import("node:fs/promises");
  const path = devLogPath();
  const line = `${JSON.stringify(event)}\n`;
  try {
    await mkdir("data", { recursive: true });
    const size = await stat(path).then(
      (info) => info.size,
      () => 0,
    );
    await (size + Buffer.byteLength(line) > MAX_DEV_LOG_BYTES
      ? writeFile(path, line)
      : appendFile(path, line));
  } catch (error) {
    process.stderr.write(`[evlog] dev log file write failed: ${String(error)}\n`);
  }
};

const loggerConfig = toLoggerConfig(evlogConfig);
initLogger(
  import.meta.env.DEV
    ? { ...loggerConfig, drain: ({ event }) => appendDevLog(event) }
    : loggerConfig,
);

const requestLogStore = new AsyncLocalStorage<RequestLogger>();
const MAX_BODY_CHARS = 32_768;
const TEXTUAL_CONTENT =
  /^(?:text\/|application\/(?:json|xml|javascript|x-www-form-urlencoded)|[^;]+\+(?:json|xml))/i;

/** Request-scoped evlog wide-event logger. */
export type WideEventLogger = RequestLogger;

/** Returns the request-scoped logger, or undefined outside a request. */
export const requestLogger = (): WideEventLogger | undefined => requestLogStore.getStore();

const headersOf = (headers: Headers): Record<string, string> =>
  Object.fromEntries(headers.entries());

const readBody = async (
  body: ReadableStream<Uint8Array> | null,
  contentType: string | null,
): Promise<unknown> => {
  if (!body) return undefined;
  if (contentType && !TEXTUAL_CONTENT.test(contentType)) return `[binary ${contentType}]`;

  const text = await new Response(body).text();
  if (text.length > MAX_BODY_CHARS) return `${text.slice(0, MAX_BODY_CHARS)}… [truncated]`;
  if (contentType?.includes("json")) {
    try {
      return JSON.parse(text);
    } catch {
      // Keep raw text when the body is not valid JSON.
    }
  }
  return text;
};

const responseOf = (value: unknown): Response | undefined => {
  if (value instanceof Response) return value;
  if (
    value &&
    typeof value === "object" &&
    "response" in value &&
    value.response instanceof Response
  ) {
    return value.response;
  }
  return undefined;
};

/** Wraps a server request in one evlog wide event; dev adds full request and response bodies. */
export const withWideEvent = <A>(
  meta: { readonly method: string; readonly path: string; readonly request?: Request },
  fn: () => A | Promise<A>,
): Promise<Awaited<A>> => {
  const log = createRequestLogger({
    method: meta.method,
    path: meta.path,
    requestId: crypto.randomUUID(),
  });
  const trace = import.meta.env.DEV && meta.request !== undefined;

  return requestLogStore.run(log, async (): Promise<Awaited<A>> => {
    try {
      if (trace && meta.request) {
        const request = meta.request.clone();
        log.set({
          request: {
            method: request.method,
            path: meta.path,
            headers: headersOf(request.headers),
            body: await readBody(request.body, request.headers.get("content-type")),
          },
        });
      }
      const result = await fn();
      const response = trace ? responseOf(result) : undefined;
      if (response) {
        const clone = response.clone();
        log.set({
          response: {
            status: clone.status,
            headers: headersOf(clone.headers),
            body: await readBody(clone.body, clone.headers.get("content-type")),
          },
        });
      }
      return result as Awaited<A>;
    } catch (error) {
      const response = trace ? responseOf(error) : undefined;
      if (response) {
        const clone = response.clone();
        log.set({
          response: {
            status: clone.status,
            headers: headersOf(clone.headers),
            body: await readBody(clone.body, clone.headers.get("content-type")),
          },
        });
      }
      throw error;
    } finally {
      log.emit();
    }
  });
};

/** Converts evlog structured errors into HTTP responses and records them on the wide event. */
export const handleEvlogError = async <A>(next: () => A | Promise<A>): Promise<A> => {
  try {
    return await next();
  } catch (error) {
    const log = requestLogStore.getStore();
    log?.error(error instanceof Error ? error : new Error(String(error)));
    if (EvlogError.isEvlogError(error)) {
      throw new Response(JSON.stringify(error.toJSON()), {
        status: error.status || 500,
        headers: { "content-type": "application/json" },
      });
    }
    throw error;
  }
};

/** Effect combinator that annotates the current evlog wide event. */
export const annotateWideEvent = (context: Record<string, unknown>): Effect.Effect<void> =>
  Effect.sync(() => requestLogStore.getStore()?.set(context));

/** Annotates the wide event from an Effect's success value without interrupting the pipeline. */
export const withWideEventAnnotation = <A, E>(
  effect: Effect.Effect<A, E>,
  context: (value: A) => Record<string, unknown>,
): Effect.Effect<A, E> => effect.pipe(Effect.tap((value) => annotateWideEvent(context(value))));

/** Records typed failures on the current wide event so errors are visible without per-module code. */
export const logEffectError = <A, E>(effect: Effect.Effect<A, E>): Effect.Effect<A, E> =>
  effect.pipe(
    Effect.tapError((error) =>
      Effect.sync(() =>
        requestLogStore
          .getStore()
          ?.error(error instanceof Error ? error : new Error(String(error))),
      ),
    ),
  );

export { createError };
