"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

export function AddAdmin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [level, setLevel] = useState("support");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  async function add() {
    setBusy(true);
    setError("");
    setMsg("");
    const res = await sendRequest("/api/admin/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, level }) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "Failed.");
    setEmail("");
    setMsg("Saved.");
    router.refresh();
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <input type="email" aria-label="Their Proveo account email" className="input min-w-52 flex-1" placeholder="Their Proveo account email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <select aria-label="Level" className="input !w-auto" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="support">Support admin</option>
          <option value="super">Super admin</option>
        </select>
        <button className="btn-primary" disabled={busy || !email} onClick={add}>Add or change</button>
      </div>
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function RemoveAdmin({ userId }: { userId: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    const res = await sendRequest("/api/admin/team", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId }) });
    setConfirm(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error || "Failed.");
    router.refresh();
  }
  if (error) return <span className="text-xs text-red-600">{error}</span>;
  return confirm ? (
    <span className="flex justify-end gap-2 text-xs">
      <button className="font-semibold text-red-600" onClick={remove}>Remove admin access</button>
      <button className="text-muted" onClick={() => setConfirm(false)}>Cancel</button>
    </span>
  ) : (
    <button className="-my-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-red-700" onClick={() => setConfirm(true)}>Remove</button>
  );
}
