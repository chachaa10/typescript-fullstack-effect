import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useSignIn, useSignUp } from "@features/authentication";
import { Button } from "@shared-ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@shared-ui/card";
import { Input } from "@shared-ui/input";

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [message, setMessage] = useState<string | null>(null);
  const signIn = useSignIn();
  const signUp = useSignUp();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    try {
      if (mode === "sign-in") {
        await signIn.mutateAsync({ email, password });
      } else {
        await signUp.mutateAsync({ email, password, name: email.split("@")[0] ?? "User" });
      }
      await navigate({ to: "/" });
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Authentication failed");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{mode === "sign-in" ? "Sign in" : "Create account"}</h2>
        </CardTitle>
        <CardDescription>Authenticate with email and password.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button type="submit" disabled={signIn.isPending || signUp.isPending}>
              {mode === "sign-in" ? "Sign in" : "Sign up"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
            >
              Switch to {mode === "sign-in" ? "sign up" : "sign in"}
            </Button>
          </div>
          {message && (
            <p role="alert" className="text-sm text-destructive">
              {message}
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
