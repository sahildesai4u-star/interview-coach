"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { sendRequest } from "@/lib/client/send-request";

type Org = { id: string; name: string; status: string; plan: string; included_interviews: number; included_screens: number };

export function OrgSettings({ org, isSuper }: { org: Org; isSuper: boolean }) {
  const router = useRouter();
    const [inc, setInc] = useState({ i: org.included_interviews, s: org.included_screens });
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  async function patch(body: Record<string, unknown>, what: string) {
    setBusy(what);
    setError("");
    setMsg("");
    const res = await sendRequest(`/api/admin/orgs/${org.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy("");
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error || "Failed.");
    setMsg("Saved.");
    setConfirmReset(false);
    router.refresh();
  }

  if (!isSuper) return <p className="text-sm text-muted">Only a super admin can change the allowance or status. Plan changes are in the section above.</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label className="label" htmlFor="ii">Included interviews</label>
          <input id="ii" type="number" min={0} className="input !w-36" value={inc.i} onChange={(e) => setInc({ ...inc, i: Number(e.target.value) })} />
        </div>
        <div>
          <label className="label" htmlFor="is">Included CV screens</label>
          <input id="is" type="number" min={0} className="input !w-36" value={inc.s} onChange={(e) => setInc({ ...inc, s: Number(e.target.value) })} />
        </div>
        <button className="btn-ghost" disabled={busy !== "" || (inc.i === org.included_interviews && inc.s === org.included_screens)} onClick={() => patch({ included_interviews: inc.i, included_screens: inc.s }, "inc")}>Save allowance</button>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {org.status !== "active" && <button className="btn-primary" disabled={busy !== ""} onClick={() => patch({ status: "active" }, "status")}>Activate</button>}
        {org.status === "active" && <button className="btn-ghost !text-red-600" disabled={busy !== ""} onClick={() => patch({ status: "suspended" }, "status")}>Suspend</button>}
        {confirmReset ? (
          <span className="flex items-center gap-2 text-sm">
            Set usage to 0 and start a new period today?
            <button className="btn-primary !py-1.5" disabled={busy !== ""} onClick={() => patch({ resetPeriod: true }, "reset")}>Yes, reset</button>
            <button className="btn-ghost !py-1.5" onClick={() => setConfirmReset(false)}>Cancel</button>
          </span>
        ) : (
          <button className="btn-ghost" disabled={busy !== ""} onClick={() => setConfirmReset(true)}>Start new period</button>
        )}
      </div>
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function Members({
  orgId,
  members,
  pending,
  seats,
  planLabel,
}: {
  orgId: string;
  seats: { used: number; limit: number };
  planLabel: string;
  members: { user_id: string; role: string; email: string | null; name: string | null }[];
  pending: { id: string; email: string; role: string }[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("recruiter");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function call(method: "POST" | "DELETE", body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    setMsg("");
    const res = await sendRequest(`/api/admin/orgs/${orgId}/members`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "Failed.");
    if (method === "POST") {
      setEmail("");
      setMsg(json.status === "added" ? "Added. They can open the workspace now." : json.mail === "sent" ? "Invitation emailed. They join when they sign in." : "Saved. They join when they sign in with that email.");
    }
    router.refresh();
  }

  const full = seats.used >= seats.limit;
  return (
    <div className="space-y-3">
      <p className="text-sm">
        <b>{seats.used} of {seats.limit}</b> HR login{seats.limit === 1 ? "" : "s"} used <span className="text-muted">({planLabel} plan{seats.limit > 1 ? "" : ", one login"}; invited people count)</span>
      </p>
      <ul className="divide-y divide-line text-sm">
        {members.map((m) => (
          <li key={m.user_id} className="flex items-center justify-between gap-3 py-2">
            <span>{m.name || m.email} <span className="text-xs text-muted">· {m.email} · {m.role}</span></span>
            <button className="-my-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-red-700" disabled={busy} onClick={() => call("DELETE", { userId: m.user_id })}>Remove</button>
          </li>
        ))}
        {pending.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-2">
            <span>{p.email} <span className="text-xs text-amber-700">· invited, not signed in yet · {p.role}</span></span>
            <button className="-my-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-red-700" disabled={busy} onClick={() => call("DELETE", { pendingId: p.id })}>Cancel</button>
          </li>
        ))}
        {!members.length && !pending.length && <li className="py-2 text-muted">No members yet.</li>}
      </ul>
      <div className="flex flex-wrap gap-2">
        <input type="email" aria-label="Email of the person to add" className="input min-w-52 flex-1" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <select aria-label="Role" className="input !w-auto" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="recruiter">Recruiter</option>
          <option value="owner">Owner</option>
        </select>
        <button className="btn-primary" disabled={busy || !email || full} onClick={() => call("POST", { email, role })}>Add member</button>
      </div>
      {full && <p className="text-xs text-amber-700">This plan&apos;s logins are all in use. Remove someone, move the workspace to a bigger plan, or ask a super admin to raise &ldquo;HR logins allowed&rdquo; in Billing.</p>}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}

type BillingOrg = { id: string; plan: string; status: string; cancel_at: string | null; pending_plan: string | null; pending_effective: string | null; payment_status: string; period_end: string | null };
type BillingAdmin = { override_until: string | null; override_reason: string | null; price_override_inr: number | null; seats_override: number | null } | null;

async function patchOrg(id: string, body: Record<string, unknown>) {
  const res = await sendRequest(`/api/admin/orgs/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, error: ((await res.json().catch(() => ({}))).error as string) || "Failed." };
}

/** Plan changes with an effective date, retention and (de)activation for every admin; billing overrides for super admins. */
export function BillingPanel({ org, bill, isSuper }: { org: BillingOrg; bill: BillingAdmin; isSuper: boolean }) {
  const router = useRouter();
  const [plan, setPlan] = useState(org.plan);
    const [when, setWhen] = useState<"now" | "date">(org.period_end && org.plan !== "trial" ? "date" : "now");
  const [date, setDate] = useState(org.period_end ? org.period_end.slice(0, 10) : new Date().toISOString().slice(0, 10));
  const [until, setUntil] = useState(bill?.override_until ? bill.override_until.slice(0, 10) : "");
  const [reason, setReason] = useState(bill?.override_reason || "");
  const [price, setPrice] = useState(bill?.price_override_inr != null ? String(bill.price_override_inr) : "");
  const [seats, setSeats] = useState(bill?.seats_override != null ? String(bill.seats_override) : "");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function go(what: string, body: Record<string, unknown>, ok = "Saved.") {
    setBusy(what);
    setError("");
    setMsg("");
    const r = await patchOrg(org.id, body);
    setBusy("");
    if (!r.ok) return setError(r.error);
    setMsg(ok);
    router.refresh();
  }

  return (
    <div className="space-y-6 text-sm">
      <div className="space-y-2">
        <p className="font-semibold">Change plan</p>
        <div className="flex flex-wrap items-end gap-2">
          <select className="input !w-auto" value={plan} onChange={(e) => setPlan(e.target.value)} aria-label="New plan">
            {(Object.keys(ORG_PLANS) as OrgPlan[]).map((k) => <option key={k} value={k}>{ORG_PLANS[k].label}</option>)}
          </select>
          <select className="input !w-auto" value={when} onChange={(e) => setWhen(e.target.value as "now" | "date")} aria-label="When">
            <option value="now">Today</option>
            <option value="date">On a date</option>
          </select>
          {when === "date" && <input type="date" aria-label="Change on" className="input !w-auto" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />}
          <button className="btn-primary" disabled={busy !== "" || plan === org.plan} onClick={() => go("plan", { planChange: { plan, effective: when === "now" ? "now" : date } }, when === "now" ? "Plan changed." : "Plan change scheduled.")}>Apply</button>
        </div>
        {org.pending_plan && <p className="text-xs text-amber-700">Queued: {ORG_PLANS[org.pending_plan as OrgPlan]?.label} from {org.pending_effective ? new Date(org.pending_effective).toLocaleDateString("en-IN") : "next billing"}. Scheduling another replaces it.</p>}
        <p className="text-xs text-muted">The next billing date is {org.period_end ? new Date(org.period_end).toLocaleDateString("en-IN") : "not set"}. A change on that date or later is what employers normally get.</p>
      </div>

      <div className="space-y-2 border-t border-line pt-4">
        <p className="font-semibold">Account</p>
        {org.cancel_at && <p className="text-xs text-red-600">Cancellation: access ends {new Date(org.cancel_at).toLocaleDateString("en-IN")}.</p>}
        <div className="flex flex-wrap gap-2">
          {org.cancel_at && org.status === "active" && <button className="btn-primary" disabled={busy !== ""} onClick={() => go("retain", { retain: true }, "Retained. The cancellation is cleared.")}>Retained: keep account</button>}
          {org.status === "active" && <button className="btn-ghost !text-red-600" disabled={busy !== ""} onClick={() => go("deact", { deactivate: true }, "Account deactivated.")}>Deactivate now</button>}
          {org.status !== "active" && <button className="btn-primary" disabled={busy !== ""} onClick={() => go("act", { activate: true }, "Account activated.")}>Activate</button>}
        </div>
      </div>

      {isSuper ? (
        <div className="space-y-4 border-t border-line pt-4">
          <p className="font-semibold">Billing override <span className="chip ml-1">Super admin</span></p>
          <div className="space-y-2">
            <p className="text-xs text-muted">Keep the workspace working past an unpaid date. The employer is not told.</p>
            <div className="flex flex-wrap items-end gap-2">
              <input type="date" className="input !w-auto" value={until} onChange={(e) => setUntil(e.target.value)} aria-label="Override until" />
              <input aria-label="Reason (internal)" className="input min-w-40 flex-1" placeholder="Reason (internal)" value={reason} onChange={(e) => setReason(e.target.value)} />
              <button className="btn-ghost" disabled={busy !== "" || !until} onClick={() => go("ov", { override: { until: new Date(`${until}T23:59:59+05:30`).toISOString(), reason } }, "Override saved.")}>Set</button>
              {bill?.override_until && <button className="btn-ghost" disabled={busy !== ""} onClick={() => go("ovc", { override: { until: null } }, "Override cleared.")}>Clear</button>}
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label className="label" htmlFor="price">Custom monthly price (₹, excl. GST)</label>
              <input id="price" type="number" min={0} className="input !w-40" placeholder="List price" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            <button className="btn-ghost" disabled={busy !== ""} onClick={() => go("price", { priceOverride: price === "" ? null : Number(price) }, "Price saved.")}>Save price</button>
            <div className="ml-2">
              <label className="label" htmlFor="seats">HR logins allowed</label>
              <input id="seats" type="number" min={1} className="input !w-28" placeholder="Plan default" value={seats} onChange={(e) => setSeats(e.target.value)} />
            </div>
            <button className="btn-ghost" disabled={busy !== ""} onClick={() => go("seats", { seatsOverride: seats === "" ? null : Number(seats) }, "Seats saved.")}>Save logins</button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" disabled={busy !== ""} onClick={() => go("paid", { recordPayment: true }, "Payment recorded. A new month has started.")}>Record payment received (bank transfer)</button>
            <button className="btn-ghost" disabled={busy !== ""} onClick={() => go("waive", { waive: true }, "This month is waived.")}>Waive this month</button>
          </div>
        </div>
      ) : (
        <p className="border-t border-line pt-4 text-xs text-muted">Billing overrides, custom prices and recorded payments are for super admins.</p>
      )}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
