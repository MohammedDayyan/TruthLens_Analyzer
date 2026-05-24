"use client";

import { Loader2, SearchCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase";

type AuthFormProps = {
  mode: "signin" | "signup";
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowser(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const isSignin = mode === "signin";

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("verified")) {
      setMessage("Email confirmed. You can sign in now.");
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        router.replace("/");
      }
    });
  }, [router, supabase]);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!supabase) {
      setMessage("Supabase auth is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
      return;
    }

    setLoading(true);

    try {
      const credentials = { email, password };
      const { error } = isSignin
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp({
            ...credentials,
            options: {
              emailRedirectTo: `${window.location.origin}/signin?verified=1`
            }
          });

      if (error) {
        throw error;
      }

      if (isSignin) {
        router.replace("/");
        router.refresh();
        return;
      }

      setPassword("");
      setMessage("Account created. Check your email, then use the confirmation link to continue.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page-shell">
      <section className="auth-card">
        <Link className="brand-return" href="/">
          <span className="logo-mark small">
            <SearchCheck size={20} aria-hidden="true" />
          </span>
          TruthLens
        </Link>

        <div>
          <p className="eyebrow">Account</p>
          <h1>{isSignin ? "Sign in" : "Create account"}</h1>
          <p className="auth-copy">
            {isSignin
              ? "Sign in to connect new analyses with your Supabase account."
              : "Create an account to save your TruthLens analysis history."}
          </p>
        </div>

        <form className="auth-form" onSubmit={submitAuth}>
          <label className="field-label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            autoComplete="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
          />

          <label className="field-label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            autoComplete={isSignin ? "current-password" : "new-password"}
            minLength={6}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Minimum 6 characters"
            required
          />

          <button className="primary-action" disabled={loading} type="submit">
            {loading ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <UserRound size={18} aria-hidden="true" />}
            {isSignin ? "Sign in" : "Create account"}
          </button>
        </form>

        {message ? <p className="auth-message">{message}</p> : null}

        <p className="auth-switch">
          {isSignin ? "New to TruthLens?" : "Already have an account?"}{" "}
          <Link href={isSignin ? "/signup" : "/signin"}>{isSignin ? "Create account" : "Sign in"}</Link>
        </p>
      </section>
    </main>
  );
}
