import { prismaAdapter } from "@prisma/orm-better-auth";
import { betterAuth } from "better-auth";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { Effect, Layer, Redacted } from "effect";
import { Database } from "@backend/platform/db";
import { Env } from "@backend/platform/config/env";
import { Mailer } from "@backend/platform/mail";
import type { AuthSession } from "@shared/contracts/identity";
import { authSessionSchema } from "@shared/contracts/identity";
import { AuthPort } from "../ports/auth-port";

export const layer = Layer.effect(
  AuthPort,
  Effect.gen(function* () {
    const db = yield* Database;
    const env = yield* Env;
    const mailer = yield* Mailer;

    const auth = betterAuth({
      database: prismaAdapter(db.raw as Parameters<typeof prismaAdapter>[0]),
      secret: Redacted.value(env.BETTER_AUTH_SECRET),
      baseURL: env.BETTER_AUTH_URL,
      emailAndPassword: { enabled: true },
      emailVerification: {
        sendOnSignUp: true,
        autoSignInAfterVerification: true,
        sendVerificationEmail: ({ user, url }) =>
          Effect.runPromise(
            mailer.send({
              to: user.email,
              subject: "Verify your email address",
              text: `Verify your email address by opening this link:\n\n${url}\n`,
              html: `<p>Verify your email address by <a href="${url}">opening this link</a>.</p>`,
            }),
          ),
      },
      // Must be the last plugin so cookie setting works with TanStack Start.
      plugins: [tanstackStartCookies()],
    });

    return {
      handler: (request: Request) => auth.handler(request),
      getSession: async (headers: Headers): Promise<AuthSession> =>
        authSessionSchema.parse(await auth.api.getSession({ headers })),
    };
  }),
);
