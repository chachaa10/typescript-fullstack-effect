import type { z } from "zod";
import { ApiError, throwApiError } from "./api-error";

/** Validated HTTP client for backend API routes; never imports backend code. */
export async function fetchJson<S extends z.ZodType>(
  url: string,
  schema: S,
  init?: RequestInit,
): Promise<z.infer<S>> {
  const response = await fetch(url, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) await throwApiError(response);
  try {
    return schema.parse(await response.json());
  } catch (cause) {
    throw new ApiError({
      status: 422,
      message: "Invalid response from server",
      why: cause instanceof Error ? cause.message : String(cause),
      fix: "Check the API contract version",
    });
  }
}
