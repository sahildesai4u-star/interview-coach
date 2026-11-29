"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PayButton from "@/components/pay-button";
import AutopayButton from "./autopay-button";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";

type Plan = { key: OrgPlan; label: string; priceInr: number; period: string };

async function post(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, error: (json.error as string) || "", message: (json.message as string) || "" };
}

export default function BillingActions({
  isOwner,
  currentPlan,
  canPay,
  payLabel,
  plans,
  hasPending,
  cancelling,
  canCancel,
  autopay,
  canAutopay,
}: {
  isOwner: boolean;
  currentPlan: OrgPlan;
  canPay: boolean;
  payLabel: string;
  plans: Plan[];
  hasPending: boolean;
  cancelling: boolean;
  canCancel: boolean;
  autopay: boolean;
  canAutopay: boolean;
}) {
  const router = useRouter();
  const [panel, setPanel] = useState<"" | "change" | "cancel">("");
  const [plan, setPlan] = useState<OrgPlan>(currentPlan);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function run(url: string, method: string, body?: unknown) {
    setBusy(true);
    setError("");
    setMsg("");
    const r = await post(url, method, body);
    setBusy(false);
    if (!r.ok) return setError(r.error || "That didn't work. Please try again.");
    setMsg(r.message || "Done.");
    setPanel("");
    setNote("");
    router.refresh();
  }

  if (!isOwner) return <p className="text-sm text-muted">Only the workspace owner can pay, change the plan or cancel. Ask them, or <Link className="text-brand" href="/support">contact support</Link>.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {canPay && <PayButton body={{}} label={payLabel} orderUrl="/api/employers/billing/pay" verifyUrl="/api/employers/billing/verify" />}
        {canAutopay && !autopay && <AutopayButton />}
        {autopay && <span className="chip !bg-emerald-500/15 !text-emerald-400">Autopay on</span>}
        <button className="btn-ghost" onClick={() => setPanel(panel === "change" ? "" : "change")}>Change plan</button>
        {canCancel && !cancelling && <button className="btn-ghost !text-red-500" onClick={() => setPanel(panel === "cancel" ? "" : "cancel")}>Cancel plan</button>}
        {cancelling && <button className="btn-ghost" disabled={busy} onClick={() => run("/api/employers/billing/cancel", "DELETE")}>Withdraw cancellation</button>}
      </div>

      {panel === "change" && (
        <div className="card space-y-3 !bg-deep">
          <p className="text-sm text-muted">
            Choose a plan. {currentPlan === "trial" || currentPlan === "payg" ? "It starts now, and you pay to begin the month." : "It takes effect at your next billing date. Until then you stay on your current plan."} Our team is told, and may get in touch.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {plans.map((p) => (
              <label key={p.key} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${plan === p.key ? "border-brand bg-brand-dark/10" : "border-line"}`}>
                <span className="flex items-center gap-2">
                  <input type="radio" name="plan" checked={plan === p.key} onChange={() => setPlan(p.key)} />
                  <b>{p.label}</b>{p.key === currentPlan && <span className="chip">Current</span>}
                </span>
                <span className="text-muted">{p.priceInr ? `₹${p.priceInr.toLocaleString("en-IN")} / ${p.period}` : "Free"}</span>
              </label>
            ))}
          </div>
          {hasPending && <p className="text-xs text-muted">You already have a change queued. Choosing your current plan withdraws it.</p>}
          <textarea className="input min-h-20" placeholder="Anything you want us to know (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy || (plan === currentPlan && !hasPending)} onClick={() => run("/api/employers/billing/change-plan", "POST", { plan, note })}>
              {plan === currentPlan ? "Withdraw queued change" : "Confirm plan change"}
            </button>
            <button className="btn-ghost" onClick={() => setPanel("")}>Close</button>
          </div>
        </div>
      )}

      {panel === "cancel" && (
        <div className="card space-y-3 !bg-deep">
          <p className="text-sm text-muted">
            Your workspace keeps working until the end of the month you have already paid for. That month isn&apos;t refunded, and you won&apos;t be charged again. You can withdraw this any time before then. Our team may reach out to see if we can help.
          </p>
          <textarea className="input min-h-20" placeholder="What made you decide? (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          <div className="flex gap-2">
            <button className="btn-primary !bg-red-600" disabled={busy} onClick={() => run("/api/employers/billing/cancel", "POST", { reason: note })}>Yes, cancel at the end of the month</button>
            <button className="btn-ghost" onClick={() => setPanel("")}>Keep my plan</button>
          </div>
        </div>
      )}

      {msg && <p className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-400" role="status">{msg}</p>}
      {error && <p className="text-sm text-red-500" role="alert">{error}</p>}
    </div>
  );
}

export const planOptions = (keys: OrgPlan[]): Plan[] => keys.map((k) => ({ key: k, label: ORG_PLANS[k].label, priceInr: ORG_PLANS[k].priceInr, period: ORG_PLANS[k].period }));
