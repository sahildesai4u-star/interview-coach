import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { fmtDate, isRecurring } from "@/lib/billing";

function Usage({ used, included }: { used: number; included: number }) {
  const pct = included ? Math.min(100, Math.round((used / included) * 100)) : 0;
  return (
    <div className="w-28">
      <p className="text-xs"><b>{used}</b> <span className="text-muted">/ {included}</span></p>
      <div className="mt-1 h-1.5 rounded-full bg-line"><div className={`h-full rounded-full ${pct >= 90 ? "bg-red-600" : "bg-brand"}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export default async function OrgsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const q = ((await searchParams).q || "").trim();
  let query = ctx.admin.from("organizations").select("id, name, status, plan, used_screens, included_screens, used_interviews, included_interviews, created_at, period_end, cancel_at, payment_status, autopay").order("created_at", { ascending: false }).limit(100);
  if (q) query = query.ilike("name", `%${q.replace(/[%,()_]/g, "")}%`);
  const { data } = await query;
  // Owner email for each workspace, so support can find who to contact.
  const orgIds = (data || []).map((o) => o.id);
  const { data: owners } = orgIds.length ? await ctx.admin.from("org_members").select("org_id, user_id, role, created_at").in("org_id", orgIds).order("created_at", { ascending: true }) : { data: [] };
  const userIds = [...new Set((owners || []).map((m) => m.user_id))];
  const { data: profs } = userIds.length ? await ctx.admin.from("profiles").select("id, email").in("id", userIds) : { data: [] };
  const emailOf = (orgId: string) => {
    const ms = (owners || []).filter((m) => m.org_id === orgId);
    const m = ms.find((x) => x.role === "owner") || ms[0];
    return (profs || []).find((p) => p.id === m?.user_id)?.email || null;
  };

  return (
    <div className="space-y-4">
      <form className="flex gap-2">
        <input name="q" defaultValue={q} className="input" placeholder="Search workspaces by name…" />
        <button className="btn-primary">Search</button>
        <Link href="/admin/employers/plans" className="btn-ghost whitespace-nowrap">Plan guide</Link>
      </form>
      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase text-muted">
              <th className="px-5 py-3 font-semibold">Workspace</th>
              <th className="px-3 py-3 font-semibold">Plan</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              <th className="px-3 py-3 font-semibold">Next due</th>
              <th className="px-3 py-3 font-semibold">Expires</th>
              <th className="px-3 py-3 font-semibold">CV screens</th>
              <th className="px-3 py-3 font-semibold">Interviews</th>
            </tr>
          </thead>
          <tbody>
            {(data || []).map((o) => (
              <tr key={o.id} className="border-b border-line last:border-0 hover:bg-raised">
                <td className="px-5 py-3"><Link href={`/admin/employers/orgs/${o.id}`} className="font-semibold hover:text-brand">{o.name}</Link><p className="text-xs text-muted">{emailOf(o.id) || "no member yet"}</p></td>
                <td className="px-3 py-3">{ORG_PLANS[o.plan as OrgPlan]?.label || o.plan}</td>
                <td className="px-3 py-3"><span className={`chip ${o.status === "active" ? "!bg-emerald-50 !text-emerald-700" : o.status === "pending" ? "!bg-amber-50 !text-amber-700" : "!bg-red-50 !text-red-700"}`}>{o.status}</span></td>
                <td className="px-3 py-3 text-xs">{isRecurring(o.plan) && o.plan !== "trial" ? <>{fmtDate(o.period_end)}<p className={o.payment_status === "paid" ? "text-muted" : "font-semibold text-amber-700"}>{o.payment_status}{o.autopay ? " · autopay" : ""}</p></> : o.plan === "trial" ? <>Trial ends {fmtDate(o.period_end)}</> : "—"}</td>
                <td className="px-3 py-3 text-xs">{o.cancel_at ? <b className="text-red-600">{fmtDate(o.cancel_at)}</b> : "—"}</td>
                <td className="px-3 py-3"><Usage used={o.used_screens} included={o.included_screens} /></td>
                <td className="px-3 py-3"><Usage used={o.used_interviews} included={o.included_interviews} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data?.length && <p className="p-5 text-sm text-muted">No workspaces found. Approve an access request to create one.</p>}
      </div>
    </div>
  );
}
