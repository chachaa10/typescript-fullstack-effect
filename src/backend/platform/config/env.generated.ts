/**
 * Generated from .env.schema by Varlock for Effect 4. Do not edit by hand.
 */
import * as Config from "effect/Config"
import * as Effect from "effect/Effect"
import * as Redacted from "effect/Redacted"
import * as Schema from "effect/Schema"
import * as SchemaIssue from "effect/SchemaIssue"

function redactErrors<A>(config: Config.Config<A>, key: string): Config.Config<A> {
  return Config.orElse(config, () => {
    const error = new Schema.SchemaError(
      new SchemaIssue.Pointer([key], new SchemaIssue.InvalidValue({ message: "<redacted>" })),
    )
    // Config.fail is typed as Config<unknown> in this Effect release, but never succeeds.
    return Config.fail(error) as Config.Config<never>
  })
}


export const config = Config.all({
  "APP_ENV": Config.Literals(["development", "test", "production"], "APP_ENV"),
  "PORT": Config.schema(Schema.Number.check(Schema.makeFilter(Number.isInteger, { expected: "an integer" })), "PORT"),
  "PUBLIC_APP_NAME": Config.String("PUBLIC_APP_NAME"),
  "BETTER_AUTH_URL": Config.String("BETTER_AUTH_URL"),
  /**
   * Development-only placeholder. Override via .env.local (varlock encrypt) or CI secrets.
   */
  "BETTER_AUTH_SECRET": redactErrors(Config.map(Config.String("BETTER_AUTH_SECRET"), Redacted.make), "BETTER_AUTH_SECRET"),
  "DATABASE_DRIVER": Config.Literals(["sqlite", "postgres"], "DATABASE_DRIVER"),
  /**
   * SQLite path (relative to project root) or PostgreSQL connection string.
   */
  "DATABASE_URL": redactErrors(Config.map(Config.String("DATABASE_URL"), Redacted.make), "DATABASE_URL"),
  "LOG_LEVEL": Config.Literals(["verbose", "normal", "quiet"], "LOG_LEVEL"),
  /**
   * SMTP transport (Mailpit by default; run `docker compose up -d mailpit`).
   */
  "SMTP_HOST": Config.String("SMTP_HOST"),
  "SMTP_PORT": Config.schema(Schema.Number.check(Schema.makeFilter(Number.isInteger, { expected: "an integer" })), "SMTP_PORT"),
  "EMAIL_FROM": Config.String("EMAIL_FROM"),
  /**
   * Mailpit HTTP API / Web UI base URL.
   */
  "MAILPIT_URL": Config.String("MAILPIT_URL"),
})

/** Loads environment values when executed, converting config failures to defects. */
export const generated = config.pipe(Effect.orDie)
