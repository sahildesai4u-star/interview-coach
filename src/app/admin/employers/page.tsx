import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="card !p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-serif text-3xl font-semibold">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}

export default async function EmployersOverview() {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const { admin } = ctx;
  const month = new Date(Date.now() - 30 * 86400000).toISOString();
  const head = { count: "exact" as const, head: true };
  const [{ data: orgs }, newReq, screens30, interviews30, reports30, { data: recent }] = await Promise.all([
    admin.from("organizations").select("id, name, status, plan, used_screens, included_screens, used_interviews, included_interviews, period_start"),
    admin.from("employer_requests").select("id", head).eq("status", "new"),
    admin.from("cv_screens").select("id", head).gte("created_at", month),
    admin.from("interviews").select("id", head).not("org_id", "is", null).gte("created_at", month),
    admin.from("org_interview_reports").select("interview_id", head).gte("created_at", month),
    admin.from("employer_requests").select("id, company, contact_name, status, created_at").order("created_at", { ascending: false }).limit(5),
  ]);
  const all = orgs || [];
  const near = all
    .filter((o) => o.status === "active")
    .map((o) => ({ ...o, pct: Math.max(o.included_screens ? o.used_screens / o.included_screens : 0, o.included_interviews ? o.used_interviews / o.included_interviews : 0) }))
    .filter((o) => o.pct >= 0.8)
    .sort((a, b) => b.pct - a.pct);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Active workspaces" value={all.filter((o) => o.status === "active").length} sub={`${all.filter((o) => o.status === "suspended").length} suspended · ${all.filter((o) => o.status === "pending").length} pending`} />
        <Stat label="New access requests" value={newReq.count ?? 0} />
        <Stat label="CVs screened (30 days)" value={screens30.count ?? 0} />
        <Stat label="Interviews (30 days)" value={interviews30.count ?? 0} sub={`${reports30.count ?? 0} completed`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-semibold">Near or over their limit</h2>
          {!near.length ? <p className="text-sm text-muted">All clear. No workspace is above 80% of its allowance.</p> : (
            <ul className="divide-y divide-line">
              {near.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/employers/orgs/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-brand">
                    <span className="text-sm font-medium">{o.name} <span className="text-xs text-muted">· {ORG_PLANS[o.plan as OrgPlan]?.label}</span></span>
                    <span className={`text-sm font-semibold ${o.pct >= 1 ? "text-red-600" : "text-amber-700"}`}>{Math.round(o.pct * 100)}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Latest access requests</h2>
            <Link href="/admin/employers/requests" className="text-sm text-brand">All requests →</Link>
          </div>
          {!recent?.length ? <p className="text-sm text-muted">No requests yet.</p> : (
            <ul className="divide-y divide-line">
              {recent.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span><b>{r.company}</b> <span className="text-muted">· {r.contact_name}</span></span>
                  <span className="chip">{r.status.replace(/_/g, " ")}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
