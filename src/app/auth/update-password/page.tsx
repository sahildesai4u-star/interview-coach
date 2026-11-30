"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Reached from the "reset password" email link (the callback signs the user in first).
export default function UpdatePassword() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message.includes("session") ? "This reset link has expired. Please request a new one." : error.message);
    setDone(true);
    setTimeout(() => router.push("/dashboard"), 1500);
  }

  return (
    <div className="mx-auto max-w-sm">
      <form onSubmit={submit} className="card space-y-4">
        <h1 className="font-serif text-3xl font-extrabold">Set a new password</h1>
        {done ? (
          <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">Password updated. Taking you to your dashboard…</p>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="pw">New password</label>
              <input id="pw" type="password" autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pw2">Confirm new password</label>
              <input id="pw2" type="password" autoComplete="new-password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button disabled={busy} className="btn-primary w-full">{busy ? "Saving…" : "Save password"}</button>
          </>
        )}
      </form>
    </div>
  );
}
