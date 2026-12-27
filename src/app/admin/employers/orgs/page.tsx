import Link from "next/link";
import { admit } from "@/lib/admin";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { isRecurring } from "@/lib/billing";
import { shortDay } from "@/lib/admin/ist";
import { Tabs } from "@/components/admin/employer-tabs";
import { Down, Filter, None, Page, Pill, Search, Sheet } from "@/components/admin/ui";

export default async function Orgs({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const { admin } = await admit(), s = await searchParams, q = (s.q || "").trim().slice(0, 80), show = s.show || "";
  let list = admin.from("organizations").select("*").order("created_at", { ascending: false }).limit(200);
  if (q) list = list.ilike("name", `%${q.replace(/[%,()_\\]/g, "")}%`);
  if (show === "due") list = list.eq("payment_status", "due").eq("status", "active"); else if (show === "trial") list = list.eq("plan", "trial"); else if (show === "closed") list = list.neq("status", "active");
  const { data } = await list, ids = (data || []).map((o) => o.id), { data: ms } = ids.length ? await admin.from("org_members").select("org_id, user_id, role, created_at").in("org_id", ids).order("created_at", { ascending: true }) : { data: [] }, { data: who } = ms?.length ? await admin.from("profiles").select("id, email").in("id", [...new Set(ms.map((m) => m.user_id))]) : { data: [] };
  const owner = (id: string) => { const l = (ms || []).filter((m) => m.org_id === id), m = l.find((x) => x.role === "owner") || l[0]; return who?.find((p) => p.id === m?.user_id)?.email || "Nobody has joined yet"; };
  return (
    <Page title="Workspaces" actions={<Down what="employers">Excel</Down>}><Tabs now="orgs" />
      <div>
        <div className="bar"><Search q={q} place="Company name" keep={{ show }} /><Filter base="/admin/employers/orgs" name="show" now={show} keep={{ q }} of={[["", "All"], ["due", "Payment due"], ["trial", "On trial"], ["closed", "Closed"]]} /></div>
        <Sheet flat>{data?.length ? <table className="tbl stackable"><thead><tr><th>Company</th><th>Plan</th><th>State</th><th>Next date</th><th className="r">Interviews</th><th className="r">CVs</th></tr></thead><tbody>{data.map((o) => <tr key={o.id}><td><Link href={`/admin/employers/orgs/${o.id}`}>{o.name}</Link><small>{owner(o.id)}</small></td><td data-l="Plan">{ORG_PLANS[o.plan as OrgPlan]?.label || o.plan}</td><td data-l="State">{o.status !== "active" ? <Pill tone="bad">{o.status === "pending" ? "Waiting" : "Closed"}</Pill> : o.cancel_at ? <Pill tone="wait">Leaving {shortDay(o.cancel_at)}</Pill> : o.payment_status === "due" ? <Pill tone="wait">Payment due</Pill> : <Pill tone="good">Open</Pill>}</td><td data-l="Next date">{o.period_end ? `${o.plan === "trial" ? "Trial ends" : isRecurring(o.plan) ? (o.autopay ? "Autopay" : "Pays by") : "Ends"} ${shortDay(o.period_end)}` : "None"}</td><td className="r" data-l="Interviews">{o.used_interviews.toLocaleString("en-IN")} of {o.included_interviews.toLocaleString("en-IN")}</td><td className="r" data-l="CVs">{o.used_screens.toLocaleString("en-IN")} of {o.included_screens.toLocaleString("en-IN")}</td></tr>)}</tbody></table> : <None title="No workspaces here">Approve an access request to open one.</None>}</Sheet>
      </div>
    </Page>
  );
}
