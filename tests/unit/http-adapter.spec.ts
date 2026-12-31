import { Effect } from "effect";
import { EvlogError, parseError } from "evlog";
import { readJson, runHttp } from "@backend/platform/http";
import { ApiError, throwApiError } from "@frontend-shared/api/api-error";

class DomainFailure extends Error {
  readonly code = "DOMAIN_FAILURE";
}

describe("platform HTTP adapter", () => {
  it("maps typed domain failures to structured evlog errors", async () => {
    const effect = Effect.fail(new DomainFailure("bad input")) as Effect.Effect<
      never,
      DomainFailure
    >;
    const promise = runHttp(effect, (error) => ({
      status: 400,
      message: "Invalid input",
      why: error.message,
      fix: "Check the payload",
    }));
    await expect(promise).rejects.toSatisfy(
      (error: unknown) =>
        EvlogError.isEvlogError(error) &&
        error.status === 400 &&
        parseError(error).fix === "Check the payload",
    );
  });

  it("returns a structured 400 for invalid JSON bodies", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      body: "{ broken",
    });
    await expect(Effect.runPromise(readJson(request))).rejects.toSatisfy(
      (error: unknown) => EvlogError.isEvlogError(error) && error.status === 400,
    );
  });

  it("preserves structured error details in the client ApiError", async () => {
    const response = new Response(
      JSON.stringify({
        message: "Invalid input",
        status: 400,
        data: { why: "title is required", fix: "Provide a title" },
      }),
      { status: 400 },
    );
    await expect(throwApiError(response)).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ApiError &&
        error.status === 400 &&
        error.why === "title is required" &&
        error.fix === "Provide a title",
    );
  });
});
