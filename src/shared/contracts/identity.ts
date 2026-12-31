import { z } from "zod";

/** Client-safe authentication contract shared by the frontend and backend. */
export const authUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  image: z.string().nullable().optional(),
  emailVerified: z.boolean().optional(),
});
export type AuthUser = z.infer<typeof authUserSchema>;

export const authSessionSchema = z
  .object({
    user: authUserSchema,
    session: z.object({
      id: z.string(),
      token: z.string(),
      expiresAt: z.union([z.string(), z.date()]),
    }),
  })
  .nullable();
export type AuthSession = z.infer<typeof authSessionSchema>;
