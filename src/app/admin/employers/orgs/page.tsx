import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";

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
  let query = ctx.admin.from("organizations").select("id, name, status, plan, used_screens, included_screens, used_interviews, included_interviews, created_at").order("created_at", { ascending: false }).limit(100);
  if (q) query = query.ilike("name", `%${q.replace(/[%,()_]/g, "")}%`);
  const { data } = await query;

  return (
    <div className="space-y-4">
      <form className="flex gap-2">
        <input name="q" defaultValue={q} className="input" placeholder="Search workspaces by name…" />
        <button className="btn-primary">Search</button>
      </form>
      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase text-muted">
              <th className="px-5 py-3 font-semibold">Workspace</th>
              <th className="px-3 py-3 font-semibold">Plan</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              <th className="px-3 py-3 font-semibold">CV screens</th>
              <th className="px-3 py-3 font-semibold">Interviews</th>
            </tr>
          </thead>
          <tbody>
            {(data || []).map((o) => (
              <tr key={o.id} className="border-b border-line last:border-0 hover:bg-raised">
                <td className="px-5 py-3"><Link href={`/admin/employers/orgs/${o.id}`} className="font-semibold hover:text-brand">{o.name}</Link></td>
                <td className="px-3 py-3">{ORG_PLANS[o.plan as OrgPlan]?.label || o.plan}</td>
                <td className="px-3 py-3"><span className={`chip ${o.status === "active" ? "!bg-emerald-50 !text-emerald-700" : o.status === "pending" ? "!bg-amber-50 !text-amber-700" : "!bg-red-50 !text-red-700"}`}>{o.status}</span></td>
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
