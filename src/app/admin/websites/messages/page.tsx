import Link from "next/link";
import { admit } from "@/lib/admin";
import { DAY, dayTime } from "@/lib/admin/ist";
import { overview } from "@/lib/websites";
import { Filter, None, Num, Page, Pages, Pill, Say, Search, Sheet } from "@/components/admin/ui";
import { Away } from "@/components/admin/web-bits";

const SIZE = 40;
export default async function Messages({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; page?: string }> }) {
  await admit();
  const [s, o] = await Promise.all([searchParams, overview()]);
  if ("error" in o) return <Away title="Emails sent" why={o.error} />;
  const q = (s.q || "").trim().slice(0, 80), low = q.toLowerCase(), show = ["failed", "owner", "proveo"].includes(s.show || "") ? s.show! : "", page = Math.max(1, Number(s.page) || 1), month = o.mails.filter((m) => o.now - m.at < 30 * DAY);
  const list = o.mails.filter((m) => (!low || `${m.name} ${m.subject}`.toLowerCase().includes(low)) && (!show || (show === "failed" ? m.went === "failed" : m.to === show))), part = list.slice((page - 1) * SIZE, page * SIZE);
  return (
    <Page title="Emails sent" sub="What the website builder wrote, to whom and when. The words themselves aren't kept.">
      {o.health.mail !== "on" && <Say tone={o.health.mail === "off" ? "bad" : undefined}>{o.health.mail === "off" ? "Email isn't connected, so nothing goes out." : "This is a test copy. No email reaches a business."}</Say>}
      <div className="week"><Num label="Last 30 days" value={month.length} /><Num label="To owners" value={month.filter((m) => m.to === "owner").length} /><Num label="Didn't go out" value={month.filter((m) => m.went === "failed").length} href="/admin/websites/messages?show=failed" /></div>
      <div><div className="bar"><Search q={q} place="Business or subject" keep={{ show }} /><Filter base="/admin/websites/messages" name="show" now={show} keep={{ q }} of={[["", "All"], ["failed", "Didn't go out"], ["owner", "To owners"], ["proveo", "To you"]]} /></div>
        <Sheet flat>{part.length ? <table className="tbl stackable"><thead><tr><th>Subject</th><th>Business</th><th>State</th><th>When</th></tr></thead><tbody>{part.map((m, i) => <tr key={i}><td><b>{m.subject[0]?.toUpperCase() + m.subject.slice(1)}</b><small>{m.to === "owner" ? "To the owner" : "To you"}</small></td><td data-l="Business">{m.site ? <Link className="link" href={`/admin/websites/${m.site}`}>{m.name}</Link> : m.name}</td><td data-l="State">{m.went === "failed" ? <Pill tone="bad">Didn&apos;t go out</Pill> : m.went === "test" ? <Pill>Test, not sent</Pill> : <Pill tone="good">Sent</Pill>}</td><td data-l="When">{dayTime(m.at)}</td></tr>)}</tbody></table> : <None title={q ? `Nothing matches “${q}”` : "No emails here"} />}<Pages base="/admin/websites/messages" page={page} size={SIZE} total={list.length} keep={{ q, show }} /></Sheet>
      </div>
    </Page>
  );
}
