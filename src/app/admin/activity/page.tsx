import Link from "next/link";
import { admit } from "@/lib/admin";
import { ago, dayTime } from "@/lib/admin/ist";
import { GROUPS, LOG, sayLog } from "@/lib/admin/say-log";
import { Down, Filter, None, Page, Pages, Sheet } from "@/components/admin/ui";
const SIZE = 50;
export default async function Log({ searchParams }: { searchParams: Promise<{ show?: string; page?: string }> }) {
  const { admin } = await admit(), s = await searchParams, show = GROUPS.some((g) => g[0] === s.show) ? s.show! : "", page = Math.max(1, Number(s.page) || 1);
  let q = admin.from("admin_actions").select("*", { count: "exact" }); if (show) q = q.in("action", Object.entries(LOG).filter(([, v]) => v[1] === show).map(([k]) => k));
  const { data, count } = await q.order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1), ids = [...new Set((data || []).map((a) => a.admin_id).filter(Boolean))], { data: who } = ids.length ? await admin.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  return (
    <Page title="Change log" sub="Everything done in this admin, by whom and when. Lines can't be changed or deleted here." actions={<Down what="activity">Excel</Down>}>
      <div><div className="bar"><Filter base="/admin/activity" name="show" now={show} of={GROUPS} /></div>
        <Sheet flat>{data?.length ? <table className="tbl stackable"><thead><tr><th>What</th><th>About</th><th>By</th><th>When</th></tr></thead><tbody>{data.map((a) => { const x = sayLog(a), p = who?.find((y) => y.id === a.admin_id), d = (a.details || {}) as Record<string, unknown>, to = d.site ? `/admin/websites/${d.site}` : d.ticket ? `/admin/tickets/${d.ticket}` : d.org_id ? `/admin/employers/orgs/${d.org_id}` : a.target_user ? `/admin/customers/${a.target_user}` : ""; return <tr key={a.id}><td><b>{x.title}</b>{x.more && <small>{x.more}</small>}</td><td data-l="About">{to ? <Link className="link" href={to}>{a.target_email || String(d.name || "Open")}</Link> : a.target_email || <span className="quiet">The site</span>}</td><td data-l="By">{a.admin_id ? p?.full_name || p?.email || "An admin" : "Proveo itself"}</td><td data-l="When"><span title={dayTime(a.created_at)}>{ago(a.created_at)}</span></td></tr>; })}</tbody></table> : <None title="Nothing here yet" />}<Pages base="/admin/activity" page={page} size={SIZE} total={count || 0} keep={{ show }} /></Sheet></div>
    </Page>
  );
}
