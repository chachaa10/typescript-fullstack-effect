/** Centralized TanStack Query keys keep invalidation consistent across features. */
export const queryKeys = {
  tasks: {
    root: ["tasks"] as const,
    all: (userId: string) => ["tasks", userId] as const,
    detail: (userId: string, id: string) => ["tasks", userId, id] as const,
  },
  auth: {
    session: ["auth", "session"] as const,
  },
} as const;
