import Link from "next/link";
import { admit } from "@/lib/admin";
import { all, sum } from "@/lib/admin/all";
import { ago, clock, DAY, dayKey, dayStart, fullDay, inr, lastDays, shortDay } from "@/lib/admin/ist";
import { interviewWeeks } from "@/lib/admin/numbers";
import { pulse } from "@/lib/admin/pulse";
import { PURPOSE } from "@/lib/admin/refund";
import { Bars } from "@/components/admin/bars";
import { Ledger, Needs, None, Page, Sheet } from "@/components/admin/ui";

export default async function Today() {
  const ctx = await admit(), { admin } = ctx, now = Date.now(), days = lastDays(14, now), from = new Date(dayStart(days[0])).toISOString();
  const [p, weeks, pays, people, ivs, talk] = await Promise.all([
    pulse(ctx), interviewWeeks(admin),
    all<{ id: string; created_at: string; amount_inr: number; purpose: string; user_id: string; status: string }>(() => admin.from("payments").select("id, created_at, amount_inr, purpose, user_id, status").in("status", ["paid", "refunded"]).gte("created_at", from).order("created_at", { ascending: false })),
    admin.from("profiles").select("id, full_name, email, created_at").eq("is_admin", false).order("created_at", { ascending: false }).limit(8),
    admin.from("interviews").select("id, user_id, mode, status, overall_score, created_at, completed_at, org_id").is("org_id", null).order("created_at", { ascending: false }).limit(10),
    admin.from("support_tickets").select("id, subject, email, created_at").order("created_at", { ascending: false }).limit(4),
  ]);
  const needs = p.alerts.filter((a) => a.side !== "websites"), other = p.alerts.filter((a) => a.side === "websites").length;
  const ids = [...new Set([...pays.slice(0, 8).map((x) => x.user_id), ...(ivs.data || []).map((x) => x.user_id)])], { data: names } = ids.length ? await admin.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const who = (id: string) => { const x = names?.find((n) => n.id === id); return x?.full_name || x?.email || "Someone"; };
  const happened = [
    ...pays.slice(0, 8).map((x) => ({ at: x.created_at, href: `/admin/payments?q=${x.id}`, title: `${who(x.user_id)} paid ${inr(x.amount_inr)}`, text: PURPOSE[x.purpose] || x.purpose })),
    ...(people.data || []).map((x) => ({ at: x.created_at, href: `/admin/customers/${x.id}`, title: `${x.full_name || x.email || "Someone"} joined`, text: "" })),
    ...(ivs.data || []).filter((x) => x.status === "completed").map((x) => ({ at: x.completed_at || x.created_at, href: `/admin/interviews/${x.id}`, title: `${who(x.user_id)} finished ${x.mode === "audio" ? "an audio" : x.mode === "text" ? "a chat" : "a video"} interview`, text: x.overall_score ? `Scored ${x.overall_score}` : "" })),
    ...(talk.data || []).map((x) => ({ at: x.created_at, href: `/admin/tickets/${x.id}`, title: "New ticket", text: x.subject })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 9);
  const money = days.map((d) => ({ label: shortDay(dayStart(d)), long: fullDay(dayStart(d)), value: sum(pays.filter((x) => dayKey(x.created_at) === d), (x) => x.amount_inr) }));
  return (
    <Page title={needs.length ? `${needs.length} thing${needs.length > 1 ? "s" : ""} need${needs.length > 1 ? "" : "s"} you` : "All clear today"} hand={`${fullDay(now)}, ${clock(now)}`} sub={other ? <Link href="/admin/websites" className="link">{other} more on the Websites tab</Link> : undefined}>
      <Needs of={needs.map((a) => ({ n: a.n, title: a.title, text: a.text, href: a.href, go: a.go, tone: a.tone }))} clear="No tickets, stuck payments or problems are waiting. Enjoy it." />
      <Sheet flat title="This week" action={<Link href="/admin/weekly" className="link">All weeks, Excel and picture</Link>}><Ledger rows={weeks.metrics.filter((m) => ["income", "visits", "signups", "started", "finished", "ai"].includes(m.key))} /></Sheet>
      <div className="cols">
        <Sheet title="Money in, last 14 days" action={<span className="num quiet">{inr(sum(money, (d) => d.value))}</span>}><Bars days={money} money what="each day" /></Sheet>
        <Sheet title="Just now">{happened.length ? <ul className="line">{happened.map((h, i) => <li key={i}><Link href={h.href} style={{ fontWeight: 620, textDecoration: "none" }}>{h.title}</Link><small>{[h.text, ago(h.at, now)].filter(Boolean).join(", ")}</small></li>)}</ul> : <None title="Nothing yet today" />}</Sheet>
      </div>
    </Page>
  );
}
