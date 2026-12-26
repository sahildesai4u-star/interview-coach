import { admit } from "@/lib/admin";
import { all, per } from "@/lib/admin/all";
import { dayKey, dayStart, fullDay, inr, lastDays, shortDay } from "@/lib/admin/ist";
import { Bars } from "@/components/admin/bars";
import { Down, Filter, None, Num, Page, Rows, Sheet } from "@/components/admin/ui";

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
export default async function Visitors({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { admin } = await admit(), q = (await searchParams).days || "", n = ["7", "90"].includes(q) ? Number(q) : 30, keys = lastDays(n), from = new Date(dayStart(keys[0])).toISOString();
  const [views, people, pays, tries] = await Promise.all([
    all<{ created_at: string; path: string; landing: boolean; source: string; device: string }>(() => admin.from("page_views").select("created_at, path, landing, source, device").gte("created_at", from).order("id")),
    all<{ id: string; signup_source: string | null }>(() => admin.from("profiles").select("id, signup_source").gte("created_at", from).eq("is_admin", false).order("id")),
    all<{ user_id: string; amount_inr: number }>(() => admin.from("payments").select("user_id, amount_inr").eq("status", "paid").gte("created_at", from).order("id")),
    all<{ role: string; score: number | null; user_id: string | null }>(() => admin.from("guest_tries").select("role, score, user_id").gte("created_at", from).order("id")),
  ]);
  // One table holds both kinds of free try: two written questions, and Gussa Test calls ("call:<customer>:<language>").
  const calls = tries.filter((t) => t.role.startsWith("call:")), written = tries.filter((t) => !t.role.startsWith("call:")), done = calls.filter((t) => t.score !== null), land = views.filter((v) => v.landing), day = per(land, (v) => dayKey(v.created_at)), from_ = new Map(people.map((p) => [p.id, p.signup_source || "unknown"]));
  const src = new Map<string, { visits: number; joined: number; paid: Set<string>; money: number }>(), row = (s: string) => src.get(s) || (src.set(s, { visits: 0, joined: 0, paid: new Set(), money: 0 }), src.get(s)!);
  for (const v of land) row(v.source || "unknown").visits++; for (const p of people) row(p.signup_source || "unknown").joined++; for (const p of pays) { const s = from_.get(p.user_id); if (s) { const r = row(s); r.paid.add(p.user_id); r.money += p.amount_inr; } }
  const payers = new Set(pays.filter((p) => from_.has(p.user_id)).map((p) => p.user_id)).size, pages = [...per(land, (v) => v.path)].map(([p, l]) => ({ label: p === "/" ? "Home page" : p.replace(/^\/interview-questions\/(.+)$/, (_, r: string) => `Questions: ${r.replaceAll("-", " ")}`), value: l.length })).sort((a, b) => b.value - a.value).slice(0, 10), way: [string, number][] = [["Visited", land.length], ["Tried something free", tries.length], ["Made an account", people.length], ["Paid", payers]];
  return (
    <Page title="Visitors" sub="Where people come from and how far they get. No cookies are used; one visit is one browser tab." actions={<><Filter base="/admin/traffic" name="days" now={q} of={[["7", "7 days"], ["", "30 days"], ["90", "90 days"]]} /><Down what="visitors" q={`&days=${n}`}>Excel</Down></>}>
      <Sheet title="From first visit to paying"><ol className="funnel">{way.map(([l, v], i) => <li key={l}><span className="fl">{l}</span><span className="fb"><i style={{ width: `${Math.max(1.2, (v / Math.max(1, way[0][1])) * 100)}%` }} /></span><b className="num">{v.toLocaleString("en-IN")}</b><small>{i ? `${pct(v, way[0][1])} of visits` : `${pct(land.filter((x) => x.device === "mobile").length, land.length)} on a phone`}</small></li>)}</ol></Sheet>
      <div className="cols"><Sheet title="Visits each day"><Bars what="each day" days={keys.map((d) => ({ label: shortDay(dayStart(d)), long: fullDay(dayStart(d)), value: day.get(d)?.length || 0 }))} /></Sheet><Sheet title="First page they see">{pages.length ? <Rows of={pages} /> : <None title="No visits yet" />}</Sheet></div>
      <Sheet flat title="Where they come from" sub="Add ?utm_source=whatsapp (or any name) to a link you share, and it gets its own line here.">{src.size ? <table className="tbl stackable"><thead><tr><th>Source</th><th className="r">Visits</th><th className="r">Joined</th><th className="r">Joined per 100</th><th className="r">Paid</th><th className="r">Money</th></tr></thead><tbody>{[...src].sort((a, b) => b[1].visits - a[1].visits).map(([k, r]) => <tr key={k}><td><b>{k}</b></td><td className="r" data-l="Visits">{r.visits}</td><td className="r" data-l="Joined">{r.joined}</td><td className="r" data-l="Joined per 100">{r.visits ? ((r.joined / r.visits) * 100).toFixed(1) : "–"}</td><td className="r" data-l="Paid">{r.paid.size}</td><td className="r" data-l="Money">{inr(r.money)}</td></tr>)}</tbody></table> : <None title="No visits yet" />}</Sheet>
      <Sheet title="The free things"><div className="week"><Num label="Gussa Test calls" value={calls.length} more={`${pct(done.length, calls.length)} stayed to the score`} /><Num label="Average Gussa score" value={done.length ? Math.round(done.reduce((a, t) => a + (t.score || 0), 0) / done.length) : "–"} more="out of 100" /><Num label="From a friend's challenge" value={calls.filter((t) => t.role.split("#")[0].endsWith(":challenge")).length} /><Num label="Tried two questions" value={written.length} more={`${written.filter((t) => t.user_id).length} then made an account`} /></div></Sheet>
    </Page>
  );
}
