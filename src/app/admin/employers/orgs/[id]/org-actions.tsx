"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";

type Org = { id: string; name: string; status: string; plan: string; included_interviews: number; included_screens: number };

export function OrgSettings({ org, isSuper }: { org: Org; isSuper: boolean }) {
  const router = useRouter();
  const [plan, setPlan] = useState(org.plan);
  const [inc, setInc] = useState({ i: org.included_interviews, s: org.included_screens });
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  async function patch(body: Record<string, unknown>, what: string) {
    setBusy(what);
    setError("");
    setMsg("");
    const res = await fetch(`/api/admin/orgs/${org.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy("");
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error || "Failed.");
    setMsg("Saved.");
    setConfirmReset(false);
    router.refresh();
  }

  if (!isSuper) return <p className="text-sm text-muted">Only a super admin can change the plan, allowance or status.</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label className="label" htmlFor="plan">Plan</label>
          <select id="plan" className="input" value={plan} onChange={(e) => setPlan(e.target.value)}>
            {(Object.keys(ORG_PLANS) as OrgPlan[]).map((k) => <option key={k} value={k}>{ORG_PLANS[k].label}</option>)}
          </select>
        </div>
        <button className="btn-ghost" disabled={busy !== "" || plan === org.plan} onClick={() => patch({ plan }, "plan")}>Change plan</button>
        <p className="w-full text-xs text-muted">Changing the plan also sets its standard allowance. Adjust it below if you agreed something different.</p>
      </div>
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
}: {
  orgId: string;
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
    const res = await fetch(`/api/admin/orgs/${orgId}/members`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "Failed.");
    if (method === "POST") {
      setEmail("");
      setMsg(json.status === "added" ? "Added. They can open the workspace now." : json.mail === "sent" ? "Invitation emailed. They join when they sign in." : "Saved. They join when they sign in with that email.");
    }
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line text-sm">
        {members.map((m) => (
          <li key={m.user_id} className="flex items-center justify-between gap-3 py-2">
            <span>{m.name || m.email} <span className="text-xs text-muted">· {m.email} · {m.role}</span></span>
            <button className="text-xs text-muted hover:text-red-600" disabled={busy} onClick={() => call("DELETE", { userId: m.user_id })}>Remove</button>
          </li>
        ))}
        {pending.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-2">
            <span>{p.email} <span className="text-xs text-amber-700">· invited, not signed in yet · {p.role}</span></span>
            <button className="text-xs text-muted hover:text-red-600" disabled={busy} onClick={() => call("DELETE", { pendingId: p.id })}>Cancel</button>
          </li>
        ))}
        {!members.length && !pending.length && <li className="py-2 text-muted">No members yet.</li>}
      </ul>
      <div className="flex flex-wrap gap-2">
        <input type="email" className="input flex-1" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <select className="input !w-auto" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="recruiter">Recruiter</option>
          <option value="owner">Owner</option>
        </select>
        <button className="btn-primary" disabled={busy || !email} onClick={() => call("POST", { email, role })}>Add member</button>
      </div>
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
