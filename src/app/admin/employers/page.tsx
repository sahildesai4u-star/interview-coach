import Link from "next/link";
import { admit } from "@/lib/admin";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { DAY, inr } from "@/lib/admin/ist";
import { sum } from "@/lib/admin/all";
import { Tabs } from "@/components/admin/employer-tabs";
import { Meter, None, Num, Page, Sheet } from "@/components/admin/ui";

export default async function Employers() {
  const { admin } = await admit(), month = new Date(Date.now() - 30 * DAY).toISOString(), head = { count: "exact" as const, head: true };
  const [{ data: orgs }, fresh, screens, ivs, { data: paid }] = await Promise.all([admin.from("organizations").select("id, name, status, plan, used_screens, included_screens, used_interviews, included_interviews"), admin.from("employer_requests").select("id", head).eq("status", "new"), admin.from("cv_screens").select("id", head).gte("created_at", month), admin.from("interviews").select("id", head).not("org_id", "is", null).gte("created_at", month), admin.from("org_payments").select("amount_inr, gst_inr").eq("status", "paid").gte("created_at", month)]);
  const open = (orgs || []).filter((o) => o.status === "active"), near = open.map((o) => ({ ...o, part: Math.max(o.included_screens ? o.used_screens / o.included_screens : 0, o.included_interviews ? o.used_interviews / o.included_interviews : 0) })).filter((o) => o.part >= 0.7).sort((a, b) => b.part - a.part);
  return (
    <Page title="Employers" sub="Companies that screen and interview candidates with Proveo.">
      <Tabs now="" fresh={fresh.count || 0} />
      <div className="week"><Num label="Open workspaces" value={open.length} more={`${(orgs || []).length - open.length} closed or waiting`} href="/admin/employers/orgs" /><Num label="New requests" value={fresh.count ?? 0} href="/admin/employers/requests" /><Num label="Money in, 30 days" value={inr(sum(paid || [], (x) => x.amount_inr + (x.gst_inr || 0)))} /><Num label="CVs screened, 30 days" value={screens.count ?? 0} /><Num label="Interviews, 30 days" value={ivs.count ?? 0} /></div>
      <Sheet title="Close to their limit" sub="A good moment to suggest a bigger plan.">{near.length ? <ul className="stack" style={{ gap: 14 }}>{near.map((o) => <li key={o.id}><div className="acts" style={{ justifyContent: "space-between" }}><Link className="link" href={`/admin/employers/orgs/${o.id}`}>{o.name}</Link><span className="quiet">{ORG_PLANS[o.plan as OrgPlan]?.label}, {Math.round(o.part * 100)}% used</span></div><Meter part={o.part} tone={o.part >= 1 ? "bad" : o.part >= 0.9 ? "wait" : undefined} label={`${Math.round(o.part * 100)} percent used`} /></li>)}</ul> : <None title="Nobody is close">Every workspace has used less than 70% of its plan.</None>}</Sheet>
    </Page>
  );
}
