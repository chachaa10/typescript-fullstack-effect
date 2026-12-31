import { z } from "zod";
import { authSessionSchema, authUserSchema, type AuthSession } from "@entities/user";
import { fetchJson } from "@frontend-shared/api/fetch-json";

const authResponseSchema = z.object({ user: authUserSchema, token: z.string() });

export const authClient = {
  getSession: (): Promise<AuthSession> => fetchJson("/api/auth/get-session", authSessionSchema),
  signIn: (email: string, password: string) =>
    fetchJson("/api/auth/sign-in/email", authResponseSchema, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  signUp: (email: string, password: string, name: string) =>
    fetchJson("/api/auth/sign-up/email", authResponseSchema, {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    }),
  signOut: async (): Promise<void> => {
    await fetchJson("/api/auth/sign-out", z.object({ success: z.literal(true) }), {
      method: "POST",
      body: "{}",
    });
  },
  sendVerificationEmail: (email: string) =>
    fetchJson("/api/auth/send-verification-email", z.object({ status: z.literal(true) }), {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
};
