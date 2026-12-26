"use client";

// Shared sign-in / sign-up card, used by /login and by the "how it works" pages under /start.

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogoMark } from "@/components/logo";
import { safeNext } from "@/lib/safe-next";
import { MOVE_NOTE_UNTIL, authReturn } from "@/lib/site";

type Tab = "signin" | "signup" | "forgot" | "link";

export function AuthCard({ next: nextProp, initialTab, embedded = false }: { next?: string; initialTab?: "signin" | "signup"; embedded?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(nextProp ?? params.get("next"));
  const [tab, setTab] = useState<Tab>(initialTab ?? (params.get("signup") ? "signup" : "signin"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState("");
  const [error, setError] = useState(
    params.get("error") === "link"
      ? "That email link has expired or was already used. Please sign in, or request a new link."
      : params.get("error")
        ? "Sign-in failed. Please try again."
        : "",
  );
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "true";
  const microsoftEnabled = process.env.NEXT_PUBLIC_MICROSOFT_LOGIN === "true";
  const linkedinEnabled = process.env.NEXT_PUBLIC_LINKEDIN_LOGIN === "true";

  const callback = (to: string) => authReturn(window.location.origin, to);

  function switchTab(t: Tab) {
    setTab(t);
    setError("");
    setInfo("");
  }

  async function google() {
    setBusy(true);
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback(next) } });
    if (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  async function microsoft() {
    setBusy(true);
    const { error } = await createClient().auth.signInWithOAuth({ provider: "azure", options: { redirectTo: callback(next), scopes: "email" } });
    if (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  async function linkedin() {
    setBusy(true);
    const { error } = await createClient().auth.signInWithOAuth({ provider: "linkedin_oidc", options: { redirectTo: callback(next) } });
    if (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    const supabase = createClient();
    try {
      if (tab === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message);
        router.push(next);
        router.refresh();
        return;
      }
      if (tab === "signup") {
        if (password.length < 8) throw new Error("Use at least 8 characters for your password.");
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: callback(next) } });
        if (error) throw error;
        if (data.session) {
          router.push(next);
          router.refresh();
          return;
        }
        setInfo(`Almost done. We sent a confirmation link to ${email}. Click it to activate your account (check Spam or Promotions if it isn't in your inbox).`);
      }
      if (tab === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: callback("/auth/update-password") });
        if (error) throw error;
        setInfo(`If an account exists for ${email}, we've sent a link to reset your password.`);
      }
      if (tab === "link") {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: callback(next) } });
        if (error) throw error;
        setInfo(`Check your inbox. We sent a sign-in link to ${email}. It may be in Spam or Promotions.`);
      }
    } catch (err) {
      const msg = (err as Error).message || "";
      setError(
        /sending|smtp|email rate|rate limit/i.test(msg)
          ? "We couldn't send the email right now. Please try again in a minute, or continue with Google."
          : msg || "Something went wrong.",
      );
    }
    setBusy(false);
  }

  const titles: Record<Tab, string> = {
    signin: "Sign in",
    signup: "Create your free account",
    forgot: "Reset your password",
    link: "Sign in with an email link",
  };

  const Title = embedded ? "h2" : "h1"; // inside another page the page keeps its own title

  return (
    <div className={embedded ? "" : "mx-auto max-w-sm pt-6"}>
      <div className="card space-y-5 !p-7">
        <div>
          {!embedded && <LogoMark className="mb-4 h-11 w-11" />}
          <Title className="text-2xl font-bold">{titles[tab]}</Title>
          {tab === "signin" && (
            <p className="mt-1 text-sm text-muted">
              New here?{" "}
              <button type="button" className="-my-1 py-1 font-semibold text-brand hover:underline" onClick={() => switchTab("signup")}>Create an account</button>
            </p>
          )}
          {tab === "signin" && Date.now() < MOVE_NOTE_UNTIL && (
            <p className="mt-3 rounded-[10px] bg-deep/60 px-3 py-2 text-sm text-ink/85">Interview practice has moved here from proveo.in. Your account is the same, so sign in as you did before.</p>
          )}
          {tab === "signup" && (
            <p className="mt-1 text-sm text-muted">
              Already have one?{" "}
              <button type="button" className="-my-1 py-1 font-semibold text-brand hover:underline" onClick={() => switchTab("signin")}>Sign in</button>
            </p>
          )}
        </div>

        {(googleEnabled || microsoftEnabled || linkedinEnabled) && (tab === "signin" || tab === "signup") && (
          <>
            {googleEnabled && <button onClick={google} disabled={busy} className="btn-ghost w-full">
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
                <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
              </svg>
              Continue with Google
            </button>}
            {linkedinEnabled && (
              <button onClick={linkedin} disabled={busy} className="btn-ghost w-full">
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                  <rect width="24" height="24" rx="4" fill="#0A66C2" />
                  <path fill="#fff" d="M7.1 9.4H4.7V19h2.4zM5.9 5a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM19.3 13.6c0-2.6-1.4-4.4-3.8-4.4-1.2 0-2.1.6-2.5 1.3V9.4h-2.3V19h2.4v-4.9c0-1.3.6-2.2 1.8-2.2s1.7.9 1.7 2.2V19h2.4z" />
                </svg>
                Continue with LinkedIn
              </button>
            )}
            {microsoftEnabled && (
              <button onClick={microsoft} disabled={busy} className="btn-ghost w-full">
                <svg width="18" height="18" viewBox="0 0 23 23" aria-hidden>
                  <path fill="#f35325" d="M1 1h10v10H1z" /><path fill="#81bc06" d="M12 1h10v10H12z" /><path fill="#05a6f0" d="M1 12h10v10H1z" /><path fill="#ffba08" d="M12 12h10v10H12z" />
                </svg>
                Continue with Microsoft
              </button>
            )}
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
            </div>
          </>
        )}

        {info ? (
          <p className="rounded-xl bg-brand/10 p-3 text-sm text-brand-dark" role="status">{info}</p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" required autoComplete="email" placeholder="you@example.com" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {(tab === "signin" || tab === "signup") && (
              <div>
                <div className="flex items-baseline justify-between">
                  <label className="label" htmlFor="password">Password</label>
                  {tab === "signin" && (
                    <button type="button" className="-my-1.5 py-1.5 text-sm font-medium text-brand hover:underline" onClick={() => switchTab("forgot")}>Forgot password?</button>
                  )}
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={tab === "signup" ? 8 : undefined}
                  autoComplete={tab === "signup" ? "new-password" : "current-password"}
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {tab === "signup" && <p className="mt-1 text-xs text-muted">At least 8 characters.</p>}
              </div>
            )}
            <button disabled={busy} className="btn-primary w-full">
              {busy ? "Please wait…" : tab === "signin" ? "Sign in" : tab === "signup" ? "Create account" : tab === "forgot" ? "Send reset link" : "Email me a sign-in link"}
            </button>
          </form>
        )}

        {error && <p className="text-sm text-red-700" role="alert">{error}</p>}

        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted">
          {tab !== "signin" && <button type="button" className="py-1 hover:text-ink hover:underline" onClick={() => switchTab("signin")}>Sign in with password</button>}
          {tab !== "link" && <button type="button" className="py-1 hover:text-ink hover:underline" onClick={() => switchTab("link")}>Use an email link instead</button>}
        </div>
      </div>
    </div>
  );
}

export function AuthCardBox(props: { next?: string; initialTab?: "signin" | "signup"; embedded?: boolean }) {
  return (
    <Suspense>
      <AuthCard {...props} />
    </Suspense>
  );
}
