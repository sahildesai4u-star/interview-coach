"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { sendRequest } from "@/lib/client/send-request";

type Req = {
  id: string; company: string; contact_name: string; email: string; phone: string | null; team_size: string | null;
  hiring_volume: string | null; message: string | null; status: string; admin_notes: string | null; org_id: string | null; created_at: string;
};

const STAGES = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "in_discussion", label: "In discussion" },
  { id: "not_going_ahead", label: "Not going ahead" },
];

export default function RequestCard({ r, isSuper }: { r: Req; isSuper: boolean }) {
  const router = useRouter();
  const [notes, setNotes] = useState(r.admin_notes || "");
  const [plan, setPlan] = useState<OrgPlan>("trial");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function call(method: "PATCH" | "POST", body: Record<string, unknown>, what: string) {
    setBusy(what);
    setError("");
    setMsg("");
    const res = await sendRequest(`/api/admin/requests/${r.id}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(json.error || "Failed.");
    if (method === "POST") {
      setMsg(json.member?.status === "added" ? "Workspace created. They already had an account and can sign in now." : "Workspace created. We emailed them an invitation to set up their account.");
    } else setMsg("Saved.");
    router.refresh();
  }

  return (
    <article className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl font-bold">{r.company}</h3>
          <p className="text-sm text-muted">{r.contact_name} · <a className="text-brand" href={`mailto:${r.email}`}>{r.email}</a>{r.phone && <> · {r.phone}</>}</p>
          <p className="mt-1 text-xs text-muted">{[r.team_size && `${r.team_size} staff`, r.hiring_volume && `hires ${r.hiring_volume.toLowerCase()}`].filter(Boolean).join(" · ")} · {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
        </div>
        {r.org_id ? (
          <Link href={`/admin/employers/orgs/${r.org_id}`} className="chip !bg-emerald-50 !text-emerald-700">Approved · open workspace</Link>
        ) : (
          <div className="flex flex-wrap gap-1">
            {STAGES.map((s) => (
              <button key={s.id} disabled={busy !== ""} onClick={() => call("PATCH", { status: s.id }, "status")} className={`rounded-full px-3 py-1 text-xs font-semibold ${r.status === s.id ? "bg-ink text-deep" : "bg-raised text-muted hover:text-ink"}`}>
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {r.message && <p className="rounded-xl bg-deep p-3 text-sm text-muted">{r.message}</p>}
      <div>
        <label className="label" htmlFor={`n-${r.id}`}>Notes (admins only)</label>
        <textarea id={`n-${r.id}`} className="input min-h-16" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button className="btn-ghost mt-2 !py-1.5" disabled={busy !== "" || notes === (r.admin_notes || "")} onClick={() => call("PATCH", { admin_notes: notes }, "notes")}>Save notes</button>
      </div>
      {!r.org_id && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <label className="text-sm text-muted" htmlFor={`p-${r.id}`}>Approve on</label>
          <select id={`p-${r.id}`} className="input !w-auto" value={plan} onChange={(e) => setPlan(e.target.value as OrgPlan)} disabled={!isSuper}>
            {(Object.keys(ORG_PLANS) as OrgPlan[]).map((k) => <option key={k} value={k}>{ORG_PLANS[k].label}</option>)}
          </select>
          <button className="btn-primary" disabled={!isSuper || busy !== ""} onClick={() => call("POST", { plan }, "approve")} title={!isSuper ? "Super admins only" : undefined}>
            {busy === "approve" ? "Creating…" : "Approve & create workspace"}
          </button>
          <Link href="/admin/employers/plans" className="text-sm text-brand" target="_blank">Plan guide ↗</Link>
        </div>
      )}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </article>
  );
}
