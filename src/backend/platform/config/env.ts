import type * as Config from "effect/Config";
import { Context, Layer } from "effect";
import { config, generated } from "./env.generated";

export type EnvShape = Config.Success<typeof config>;

/** Typed environment backed by Varlock's Effect 4 codegen. */
export class Env extends Context.Service<Env, EnvShape>()("shared/Env") {
  static readonly layer = Layer.effect(Env, generated);
}

export { config as envConfig, generated as generatedEnv };
