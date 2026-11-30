import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useOnline } from "@/hooks/use-online";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Owner sign in — NGESSI LIBRARY" },
      { name: "description", content: "Sign in to manage the NGESSI LIBRARY catalogue." },
      { property: "og:title", content: "Owner sign in — NGESSI LIBRARY" },
      { property: "og:description", content: "Sign in to manage the NGESSI LIBRARY catalogue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const online = useOnline();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Already signed in: go straight to the desk.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!online) {
      setNotice("An internet connection is needed to sign in or manage your account.");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/admin", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error) throw error;
        if (data.session) await navigate({ to: "/admin", replace: true });
        else {
          setMode("signin");
          setNotice("Sign in with your email and password. No email verification is needed.");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice("If that email has an account, a link to set a new password is on its way.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const heading =
    mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Reset password";

  return (
    <div className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center px-6 py-16">
      <Link to="/" className="eyebrow text-muted-foreground">
        ← NGESSI Library
      </Link>
      <h1 className="font-display mt-6 text-5xl leading-none">{heading}</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        An account is optional. Everyone sees the same library; only the administrator can manage
        it.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 rounded-full px-5"
          />
        </div>
        {mode !== "forgot" && (
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 rounded-full px-5"
            />
          </div>
        )}
        <Button
          type="submit"
          disabled={busy || !online}
          className="h-12 w-full rounded-full text-base"
        >
          {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
        </Button>
      </form>

      {!online && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          Sign in needs internet. You can still browse the saved library.
        </p>
      )}

      {notice && (
        <p role="status" className="glass-flat mt-4 rounded-2xl p-4 text-sm">
          {notice}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {mode !== "signin" && (
          <button
            type="button"
            className="underline underline-offset-4"
            onClick={() => setMode("signin")}
          >
            Back to sign in
          </button>
        )}
        {mode === "signin" && (
          <>
            <button
              type="button"
              className="underline underline-offset-4"
              onClick={() => setMode("signup")}
            >
              Create account
            </button>
            <button
              type="button"
              className="underline underline-offset-4"
              onClick={() => setMode("forgot")}
            >
              Forgot password?
            </button>
          </>
        )}
      </div>
      <Button asChild variant="link" className="mt-6 h-11 justify-start px-0">
        <Link to="/">Continue without an account</Link>
      </Button>
    </div>
  );
}
