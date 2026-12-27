import Link from "next/link";
import { admit } from "@/lib/admin";
import { DAY, dayTime } from "@/lib/admin/ist";
import { overview } from "@/lib/websites";
import { Filter, None, Num, Page, Pages, Pill, Say, Search, Sheet } from "@/components/admin/ui";

const SIZE = 40, SHOW = ["failed", "owner", "proveo", "studio"];
type Line = { at: number; recent: boolean; subject: string; to: "owner" | "proveo"; went: string; name: string; href: string; studio: boolean };
// Two senders share this list. The website builder keeps its own record. The emails from Studio's form are kept here,
// so they show even while the builder can't be reached.
export default async function Messages({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; page?: string }> }) {
  const { admin } = await admit(), now = Date.now();
  const [s, o, { data: log }] = await Promise.all([searchParams, overview(), admin.from("email_log").select("id, created_at, subject, status, ref").eq("side", "websites").order("created_at", { ascending: false }).limit(1000)]);
  const refs = [...new Set((log || []).flatMap((m) => m.ref || []))].slice(0, 200), { data: from } = refs.length ? await admin.from("studio_enquiries").select("id, name, business").in("id", refs) : { data: [] }, who = new Map((from || []).map((e) => [e.id, e.business || e.name]));
  const all: Line[] = [
    ...(log || []).map((m) => ({ at: Date.parse(m.created_at), recent: now - Date.parse(m.created_at) < 30 * DAY, subject: m.subject, to: "proveo" as const, went: m.status, name: who.get(m.ref) || "Studio's form", href: "/admin/websites/enquiries", studio: true })),
    ...("error" in o ? [] : o.mails.map((m) => ({ at: m.at, recent: o.now - m.at < 30 * DAY, subject: m.subject, to: m.to, went: m.went, name: m.name, href: m.site ? `/admin/websites/${m.site}` : "", studio: false }))),
  ].sort((a, b) => b.at - a.at);
  const q = (s.q || "").trim().slice(0, 80), low = q.toLowerCase(), show = SHOW.includes(s.show || "") ? s.show! : "", page = Math.max(1, Number(s.page) || 1), month = all.filter((m) => m.recent);
  const list = all.filter((m) => (!low || `${m.name} ${m.subject}`.toLowerCase().includes(low)) && (!show || (show === "failed" ? m.went === "failed" : show === "studio" ? m.studio : m.to === show))), part = list.slice((page - 1) * SIZE, page * SIZE);
  return (
    <Page title="Emails sent" sub="What the website builder and Studio's form sent, to whom and when. The words themselves aren't kept. Studio's lines are deleted after 90 days.">
      {"error" in o ? <Say tone="wait">{o.error}{log?.length ? " Studio's emails are below." : ""}</Say> : o.health.mail !== "on" && <Say tone={o.health.mail === "off" ? "bad" : undefined}>{o.health.mail === "off" ? "Email isn't connected to the builder, so nothing goes out to a business." : "This is a test copy. No email reaches a business."}</Say>}
      <div className="week"><Num label="Last 30 days" value={month.length} /><Num label="To owners" value={month.filter((m) => m.to === "owner").length} /><Num label="Didn't go out" value={month.filter((m) => m.went === "failed").length} href="/admin/websites/messages?show=failed" /></div>
      <div><div className="bar"><Search q={q} place="Business or subject" keep={{ show }} /><Filter base="/admin/websites/messages" name="show" now={show} keep={{ q }} of={[["", "All"], ["failed", "Didn't go out"], ["owner", "To owners"], ["proveo", "To you"], ["studio", "Studio"]]} /></div>
        <Sheet flat>{part.length ? <table className="tbl stackable"><thead><tr><th>Subject</th><th>Business</th><th>State</th><th>When</th></tr></thead><tbody>{part.map((m, i) => <tr key={i}><td><b>{m.subject[0]?.toUpperCase() + m.subject.slice(1)}</b><small>{m.to === "owner" ? "To the owner" : "To you"}</small></td><td data-l="Business">{m.href ? <Link className="link" href={m.href}>{m.name}</Link> : m.name}</td><td data-l="State">{m.went === "failed" ? <Pill tone="bad">Didn&apos;t go out</Pill> : m.went === "test" ? <Pill>Test, not sent</Pill> : <Pill tone="good">Sent</Pill>}</td><td data-l="When">{dayTime(m.at)}</td></tr>)}</tbody></table> : <None title={q ? `Nothing matches “${q}”` : "No emails here"}>{q || show ? "Choose another filter above." : "The email about the next Studio enquiry shows here."}</None>}<Pages base="/admin/websites/messages" page={page} size={SIZE} total={list.length} keep={{ q, show }} /></Sheet>
      </div>
    </Page>
  );
}
