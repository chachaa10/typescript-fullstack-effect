export interface ApiErrorDetails {
  readonly status: number;
  readonly code?: string | undefined;
  readonly why?: string | undefined;
  readonly fix?: string | undefined;
  readonly link?: string | undefined;
}

/** Structured API error preserving evlog's why/fix/link fields across the HTTP boundary. */
export class ApiError extends Error implements ApiErrorDetails {
  readonly status: number;
  readonly code?: string;
  readonly why?: string;
  readonly fix?: string;
  readonly link?: string;

  constructor(details: ApiErrorDetails & { readonly message: string }) {
    super(details.message);
    this.name = "ApiError";
    this.status = details.status;
    this.code = details.code;
    this.why = details.why;
    this.fix = details.fix;
    this.link = details.link;
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

/** Parses an unsuccessful HTTP response into a structured ApiError. */
export const throwApiError = async (response: Response): Promise<never> => {
  const body = (await response.json().catch(() => ({}))) as Partial<ApiErrorDetails> & {
    readonly message?: string;
    readonly data?: Partial<ApiErrorDetails> | undefined;
  };
  const details = { ...body.data, ...body };
  throw new ApiError({
    status: response.status,
    message: details.message ?? `Request failed (${response.status})`,
    code: details.code,
    why: details.why,
    fix: details.fix,
    link: details.link,
  });
};
