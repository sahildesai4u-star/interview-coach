import Link from "next/link";
import { admit } from "@/lib/admin";
import { MODES } from "@/lib/config";
import { ago, DAY } from "@/lib/admin/ist";
import { stopped, type Iv } from "@/lib/admin/stopped";
import { Act } from "@/components/admin/act";
import { Down, Filter, None, Num, Page, Pages, Pill, Sheet } from "@/components/admin/ui";

const SIZE = 30;
export default async function Interviews({ searchParams }: { searchParams: Promise<{ show?: string; page?: string }> }) {
  const { admin } = await admit(), s = await searchParams, show = s.show || "", page = Math.max(1, Number(s.page) || 1), head = { count: "exact" as const, head: true }, week = new Date(Date.now() - 7 * DAY).toISOString(), hour = new Date(Date.now() - 3_600_000).toISOString();
  const base = () => admin.from("interviews").select("id, user_id, mode, status, target_role, overall_score, paid, price_inr, created_at, questions, answers, scoring_at, org_id", { count: "exact" });
  let q = base();
  if (show === "failed") q = q.eq("status", "in_progress").not("scoring_at", "is", null).lt("created_at", hour);
  if (show === "open") q = q.eq("status", "in_progress");
  if (show === "locked") q = q.eq("status", "completed").gt("price_inr", 0).eq("paid", false).is("org_id", null);
  if (show === "employers") q = q.not("org_id", "is", null);
  const [{ data, count }, started, finished, failed] = await Promise.all([q.order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1), admin.from("interviews").select("id", head).gte("created_at", week), admin.from("interviews").select("id", head).eq("status", "completed").gte("created_at", week), admin.from("interviews").select("id", head).eq("status", "in_progress").not("scoring_at", "is", null).lt("created_at", hour)]);
  const list = (data || []) as Iv[], ids = [...new Set(list.map((i) => i.user_id))], { data: people } = ids.length ? await admin.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  return (
    <Page title="Interviews" sub="What people started, how far they got, and the ones that need a hand." actions={<Down what="interviews">Excel</Down>}>
      <div className="week"><Num label="Started, last 7 days" value={started.count ?? 0} /><Num label="Finished" value={finished.count ?? 0} more={started.count ? `${Math.round(((finished.count || 0) / started.count) * 100)}% of those started` : undefined} /><Num label="Report failed" value={failed.count ?? 0} more={failed.count ? "You can make these reports now" : "None waiting"} href="/admin/interviews?show=failed" /></div>
      <div>
        <div className="bar"><Filter base="/admin/interviews" name="show" now={show} of={[["", "All"], ["failed", "Report failed", failed.count ?? 0], ["open", "Not finished"], ["locked", "Finished, not paid"], ["employers", "For employers"]]} /></div>
        <Sheet flat>
          {list.length ? <table className="tbl stackable"><thead><tr><th>Person</th><th>Interview</th><th>State</th><th>When</th><th /></tr></thead><tbody>{list.map((i) => { const p = people?.find((x) => x.id === i.user_id), st = i.status === "completed" ? null : stopped(i); return (
            <tr key={i.id}><td><Link href={`/admin/interviews/${i.id}`}>{p?.full_name || p?.email || "Someone"}</Link><small>{i.target_role}</small></td><td data-l="Interview">{MODES[i.mode]?.label.replace(" interview", "") || i.mode}{i.org_id && ", for an employer"}</td><td data-l="State">{st ? <Pill tone={st.tone}>{st.text}</Pill> : <Pill tone="good">{i.overall_score === null ? "Finished" : `Scored ${i.overall_score}`}</Pill>}</td><td data-l="When">{ago(i.created_at)}</td><td><div className="acts">{st?.make && <Act act="interview.report" data={{ id: i.id }} className="btn slim" ask={{ title: "Make this report now?", text: "The answers are saved. The AI scores them again, which takes about a minute and costs around ₹4.", yes: "Make the report" }}>Make the report</Act>}</div></td></tr>); })}</tbody></table>
            : <None title="Nothing here">{show === "failed" ? "Every finished interview got its report." : "Choose another filter above."}</None>}
          <Pages base="/admin/interviews" page={page} size={SIZE} total={count || 0} keep={{ show }} />
        </Sheet>
      </div>
    </Page>
  );
}
