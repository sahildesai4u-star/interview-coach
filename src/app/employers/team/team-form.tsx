"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

export default function TeamForm({ isOwner, full, members, pending, meId }: { isOwner: boolean; full: boolean; members: { user_id: string; role: string; email: string | null }[]; pending: { id: string; email: string }[]; meId: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function call(method: "POST" | "DELETE", body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    setMsg("");
    const res = await sendRequest("/api/employers/team", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "That didn't work.");
    if (method === "POST") {
      setEmail("");
      setMsg(json.status === "added" ? "Added. They can open the workspace now." : "Invitation sent. They join when they sign in with that email.");
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-line text-sm">
        {members.map((m) => (
          <li key={m.user_id} className="flex items-center justify-between gap-3 py-2.5">
            <span>{m.email || "Member"} <span className="text-xs text-muted">· {m.role === "owner" ? "Owner" : "Recruiter"}{m.user_id === meId ? " · you" : ""}</span></span>
            {isOwner && m.role !== "owner" && <button className="-my-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-red-700" disabled={busy} onClick={() => call("DELETE", { userId: m.user_id })}>Remove</button>}
          </li>
        ))}
        {pending.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
            <span>{p.email} <span className="text-xs text-amber-800">· invited, hasn&apos;t signed in yet</span></span>
            {isOwner && <button className="-my-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-red-700" disabled={busy} onClick={() => call("DELETE", { pendingId: p.id })}>Cancel</button>}
          </li>
        ))}
      </ul>
      {isOwner && (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (email) call("POST", { email }); }}>
          <input type="email" required className="input min-w-52 flex-1" placeholder="colleague@company.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={full} aria-label="Colleague's work email" />
          <button className="btn-primary" disabled={busy || full || !email}>Add HR colleague</button>
        </form>
      )}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
