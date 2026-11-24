"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CustomerActions({
  mode,
  defaultEmail,
  blocked = false,
  isAdmin = false,
  lockedInterviews = [],
}: {
  mode: "grant-only" | "full";
  defaultEmail: string;
  blocked?: boolean;
  isAdmin?: boolean;
  lockedInterviews?: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
  const [grantMode, setGrantMode] = useState<"audio" | "video">("video");
  const [count, setCount] = useState(1);
  const [interviewId, setInterviewId] = useState(lockedInterviews[0]?.id || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function act(action: string, extra: Record<string, unknown> = {}, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, action, ...extra }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg({ ok: res.ok, text: res.ok ? json.message : json.error || "Failed." });
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        {mode === "grant-only" && (
          <div className="min-w-56 flex-1">
            <label className="label">Customer email</label>
            <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="customer@gmail.com" />
          </div>
        )}
        <div>
          <label className="label">Type</label>
          <select className="input" value={grantMode} onChange={(e) => setGrantMode(e.target.value as "audio" | "video")}>
            <option value="video">Video interview</option>
            <option value="audio">Audio interview</option>
          </select>
        </div>
        <div>
          <label className="label">How many</label>
          <div className="flex gap-1">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" onClick={() => setCount(n)} className={count === n ? "btn-primary !px-4" : "btn-ghost !px-4"}>{n}</button>
            ))}
          </div>
        </div>
        <button disabled={busy || !email} className="btn-primary" onClick={() => act("grant", { mode: grantMode, count })}>
          Give {count} free {grantMode}
        </button>
      </div>

      {mode === "full" && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          {lockedInterviews.length > 0 && (
            <div className="flex gap-2">
              <select className="input !w-auto" value={interviewId} onChange={(e) => setInterviewId(e.target.value)}>
                {lockedInterviews.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
              </select>
              <button disabled={busy} className="btn-ghost" onClick={() => act("unlock_interview", { interviewId })}>Unlock report free</button>
            </div>
          )}
          <button disabled={busy} className="btn-ghost" onClick={() => act("reset_identity", {}, "Clear this account's name lock? Their next CV upload will set a new name.")}>Reset name lock</button>
          <button disabled={busy} className="btn-ghost" onClick={() => act("reset_cv_limit")}>Reset CV upload limit</button>
          <button
            disabled={busy}
            className={blocked ? "btn-ghost" : "btn-ghost !text-red-600"}
            onClick={() => act(blocked ? "unblock" : "block", {}, blocked ? undefined : "Block this customer? They won't be able to start interviews.")}
          >
            {blocked ? "Unblock" : "Block customer"}
          </button>
          <button
            disabled={busy}
            className="btn-ghost"
            onClick={() => act(isAdmin ? "remove_admin" : "make_admin", {}, isAdmin ? "Remove admin access?" : "Give this person full admin access?")}
          >
            {isAdmin ? "Remove admin" : "Make admin"}
          </button>
        </div>
      )}

      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}
