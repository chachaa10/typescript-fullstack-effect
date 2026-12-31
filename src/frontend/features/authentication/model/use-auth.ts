import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { queryKeys } from "@frontend-shared/api/query-keys";
import { authClient } from "../api/session-client";

export function useSignIn() {
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authClient.signIn(email, password),
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: ({ email, password, name }: { email: string; password: string; name: string }) =>
      authClient.signUp(email, password, name),
  });
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authClient.signOut(),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: queryKeys.tasks.root });
      await router.invalidate();
    },
  });
}

export function useSendVerificationEmail() {
  const router = useRouter();
  return useMutation({
    mutationFn: (email: string) => authClient.sendVerificationEmail(email),
    onSuccess: () => router.invalidate(),
  });
}
