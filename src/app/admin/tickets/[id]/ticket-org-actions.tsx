"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

// Quick actions on a plan-change or cancellation ticket. The employer's request already took effect (or is queued):
// these let an admin offer retention or undo it, and resolve the ticket.
export default function TicketOrgActions({ orgId, kind, active, hasPending, cancelling }: { orgId: string; kind: string; active: boolean; hasPending: boolean; cancelling: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function go(body: Record<string, unknown>, ok: string) {
    setBusy(true);
    setError("");
    setMsg("");
    const res = await sendRequest(`/api/admin/orgs/${orgId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    if (!res.ok) return setError(((await res.json().catch(() => ({}))).error as string) || "Failed.");
    setMsg(ok);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      {kind === "plan_change" && (
        <>
          <p className="text-xs text-muted">{hasPending ? "The change is queued and will happen on its date, even if you do nothing." : "No change is queued any more."}</p>
          {hasPending && <button className="btn-ghost w-full !py-1.5" disabled={busy} onClick={() => go({ clearPending: true }, "Plan change withdrawn. Ticket resolved.")}>Withdraw the plan change</button>}
        </>
      )}
      {kind === "cancellation" && (
        <>
          <p className="text-xs text-muted">{cancelling ? "They keep access until the date, then the account closes unless you retain them." : "No cancellation is pending."}</p>
          {cancelling && active && <button className="btn-primary w-full !py-1.5" disabled={busy} onClick={() => go({ retain: true }, "Retained. Cancellation cleared and ticket resolved.")}>Retained: keep the account</button>}
          {active && <button className="btn-ghost w-full !py-1.5 !text-red-600" disabled={busy} onClick={() => go({ deactivate: true }, "Account deactivated. Ticket resolved.")}>Deactivate now</button>}
          {!active && <button className="btn-ghost w-full !py-1.5" disabled={busy} onClick={() => go({ activate: true }, "Account activated.")}>Activate account</button>}
        </>
      )}
      {msg && <p className="text-xs text-emerald-700">{msg}</p>}
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}
