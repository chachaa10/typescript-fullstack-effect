import { useSearch } from "@tanstack/react-router";
import { useSendVerificationEmail, useSignOut } from "@features/authentication";
import type { AuthUser } from "@entities/user";
import { Button } from "@shared-ui/button";

const verificationErrors: Readonly<Record<string, string>> = {
  TOKEN_EXPIRED: "This verification link has expired. Request a new verification email below.",
  INVALID_TOKEN: "This verification link is invalid.",
  USER_NOT_FOUND: "We could not find the account for this verification link.",
};

export function AuthStatus({ user }: { readonly user: AuthUser | null }) {
  const signOut = useSignOut();
  const resend = useSendVerificationEmail();
  const { error } = useSearch({ from: "/" });

  return (
    <>
      <nav aria-label="Authentication" className="mb-6 flex items-center justify-between">
        {user ? (
          <>
            <span className="text-sm text-muted-foreground">Signed in as {user.email}</span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Sign out"
                disabled={signOut.isPending}
                onClick={() => signOut.mutate()}
              >
                {signOut.isPending ? "Signing out…" : "Sign out"}
              </Button>
              {signOut.isError && (
                <p role="alert" className="text-sm text-destructive">
                  {signOut.error instanceof Error ? signOut.error.message : "Sign out failed"}
                </p>
              )}
            </div>
          </>
        ) : (
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<a href="/login" aria-label="Sign in" />}
          >
            Sign in
          </Button>
        )}
      </nav>
      {(error || (user && !user.emailVerified)) && (
        <output className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
          <span>
            {error
              ? (verificationErrors[error] ?? "Email verification failed.")
              : `Verify your email address using the link sent to ${user?.email}.`}
          </span>
          {user && !user.emailVerified && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={resend.isPending}
              onClick={() => resend.mutate(user.email)}
            >
              {resend.isPending ? "Sending…" : "Resend verification email"}
            </Button>
          )}
          {resend.isSuccess && (
            <span className="text-muted-foreground">Verification email sent.</span>
          )}
          {resend.isError && (
            <p role="alert" className="text-destructive">
              {resend.error instanceof Error ? resend.error.message : "Could not send email"}
            </p>
          )}
        </output>
      )}
    </>
  );
}
