import { Context, Data, Effect, Layer } from "effect";
import { createTransport } from "nodemailer";
import { Env } from "../config/env";

export class MailError extends Data.TaggedError("MailError")<{
  readonly message: string;
  readonly cause: unknown;
}> {}

export interface MailMessage {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html?: string | undefined;
}

export interface MailerShape {
  send(message: MailMessage): Effect.Effect<void, MailError>;
}

/** SMTP transport shared by platform consumers (Better Auth verification emails). */
export class Mailer extends Context.Service<Mailer, MailerShape>()("platform/Mailer") {
  static readonly layer = Layer.effect(
    Mailer,
    Effect.gen(function* () {
      const env = yield* Env;
      const transport = createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: false,
      });

      return {
        send: (message: MailMessage) =>
          Effect.tryPromise({
            try: () =>
              transport.sendMail({ from: env.EMAIL_FROM, ...message }).then(() => undefined),
            catch: (cause) => new MailError({ message: "Failed to send email", cause }),
          }),
      };
    }),
  );
}
