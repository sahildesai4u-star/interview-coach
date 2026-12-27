import { admit } from "@/lib/admin";
import { DAY, dayTime } from "@/lib/admin/ist";
import { Filter, None, Num, Page, Pages, Pill, Search, Sheet } from "@/components/admin/ui";
const KIND: Record<string, string> = { reminder: "Reminder", ticket: "Ticket", team: "To you", kit: "Kit", invite: "Invitation", bill: "Bill", other: "Other" }, SIZE = 40;
export default async function Emails({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; page?: string }> }) {
  const { admin } = await admit(), s = await searchParams, q = (s.q || "").trim().slice(0, 80), t = q.replace(/[%,()"\\*_]/g, " ").trim(), show = s.show || "", page = Math.max(1, Number(s.page) || 1), head = { count: "exact" as const, head: true }, month = new Date(Date.now() - 30 * DAY).toISOString();
  let list = admin.from("email_log").select("*", { count: "exact" }).eq("side", "interviews");
  if (t) list = list.or(`to_email.ilike.%${t}%,subject.ilike.%${t}%`); if (show === "failed") list = list.eq("status", "failed"); else if (show) list = list.eq("kind", show);
  const [{ data, count }, sent, failed] = await Promise.all([list.order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1), admin.from("email_log").select("id", head).eq("side", "interviews").gte("created_at", month), admin.from("email_log").select("id", head).eq("side", "interviews").eq("status", "failed").gte("created_at", month)]);
  return (
    <Page title="Emails sent" sub="Which emails the interview site sent, to whom and when. What they said isn't kept. Lines are deleted after 90 days.">
      <div className="week"><Num label="Last 30 days" value={sent.count ?? 0} /><Num label="Didn't go out" value={failed.count ?? 0} href="/admin/emails?show=failed" /></div>
      <div><div className="bar"><Search q={q} place="Email or subject" keep={{ show }} /><Filter base="/admin/emails" name="show" now={show} keep={{ q }} of={[["", "All"], ["failed", "Didn't go out"], ["reminder", "Reminders"], ["ticket", "Tickets"], ["invite", "Invitations"], ["team", "To you"]]} /></div>
        <Sheet flat>{data?.length ? <table className="tbl stackable"><thead><tr><th>Subject</th><th>To</th><th>State</th><th>When</th></tr></thead><tbody>{data.map((m) => <tr key={m.id}><td><b>{m.subject}</b><small>{KIND[m.kind] || m.kind}</small></td><td data-l="To"><span style={{ overflowWrap: "anywhere" }}>{m.to_email}</span></td><td data-l="State">{m.status === "sent" ? <Pill tone="good">Sent</Pill> : <Pill tone="bad">Didn&apos;t go out</Pill>}</td><td data-l="When">{dayTime(m.created_at)}</td></tr>)}</tbody></table> : <None title="No emails here">The list starts on the day this admin goes live.</None>}<Pages base="/admin/emails" page={page} size={SIZE} total={count || 0} keep={{ q, show }} /></Sheet></div>
    </Page>
  );
}
