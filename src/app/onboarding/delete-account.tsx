"use client";

import { useState } from "react";
import { sendRequest } from "@/lib/client/send-request";

// "Delete my account": removes the account and personal data for good (after typing DELETE).
export default function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function del() {
    setBusy(true);
    setError("");
    const res = await sendRequest("/api/account/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: text }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Something went wrong.");
      setBusy(false);
      return;
    }
    await fetch("/auth/signout", { method: "POST" }).catch(() => null);
    window.location.href = "/?deleted=1";
  }

  return (
    <section className="mt-10 rounded-2xl border border-line bg-white p-5">
      <h2 className="font-semibold">Your data</h2>
      <p className="mt-1 text-sm text-muted">You can delete your account at any time. This permanently removes your CV, interviews, reports, test results, CV Studio work and support tickets. It can&apos;t be undone.</p>
      <p className="mt-1 text-xs text-muted">Payment records: our payment partner Razorpay keeps its own record of your payments, as Indian tax and payment rules require. We can&apos;t delete those.</p>
      {!open ? (
        <button className="-ml-2 mt-2 rounded-lg p-2 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => setOpen(true)}>Delete my account</button>
      ) : (
        <div className="mt-3 space-y-2">
          <label className="label" htmlFor="confirm-delete">Type DELETE to confirm</label>
          <input id="confirm-delete" className="input" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
          <div className="flex gap-2">
            <button className="btn-primary !bg-red-600" disabled={busy || text.trim().toUpperCase() !== "DELETE"} onClick={del}>{busy ? "Deleting…" : "Delete permanently"}</button>
            <button className="btn-ghost" onClick={() => { setOpen(false); setText(""); }}>Cancel</button>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      )}
    </section>
  );
}
