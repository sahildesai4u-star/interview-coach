import Link from "next/link";
import { admit, TICKET_CATEGORIES } from "@/lib/admin";
import { siteSettings } from "@/lib/site-settings";
import { ago } from "@/lib/admin/ist";
import { Act } from "@/components/admin/act";
import { Filter, None, Page, Pages, Pill, Search, Sheet } from "@/components/admin/ui";

const SIZE = 30;
export default async function Tickets({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; page?: string }> }) {
  const { admin } = await admit(), s = await searchParams, show = s.show || "", q = (s.q || "").trim().slice(0, 80), t = q.replace(/[%,()"\\*_]/g, " ").trim(), page = Math.max(1, Number(s.page) || 1), head = { count: "exact" as const, head: true };
  let list = admin.from("support_tickets").select("id, subject, email, contact_name, status, category, unread_by_admin, updated_at, source", { count: "exact" });
  if (t) list = list.or(`subject.ilike.%${t}%,email.ilike.%${t}%,contact_name.ilike.%${t}%`);
  if (show === "done") list = list.eq("status", "resolved"); else if (show === "all" || t) { /* everything */ } else if (show === "wait") list = list.neq("status", "resolved").eq("unread_by_admin", false); else list = list.neq("status", "resolved").eq("unread_by_admin", true);
  const [{ data, count }, mine, theirs, { saved_replies: saved }] = await Promise.all([list.order("updated_at", { ascending: show === "" && !t }).range((page - 1) * SIZE, page * SIZE - 1), admin.from("support_tickets").select("id", head).neq("status", "resolved").eq("unread_by_admin", true), admin.from("support_tickets").select("id", head).neq("status", "resolved").eq("unread_by_admin", false), siteSettings()]);
  return (
    <Page title="Tickets" sub="Questions from the Help page and by email. Your answer goes out by email, and theirs comes back here.">
      <div>
        <div className="bar"><Search q={q} place="Subject, name or email" /><Filter base="/admin/tickets" name="show" now={t ? "all" : show} of={[["", "For you to answer", mine.count ?? 0], ["wait", "Waiting for them", theirs.count ?? 0], ["done", "Done"], ["all", "All"]]} /></div>
        <Sheet flat>
          {data?.length ? <table className="tbl stackable"><thead><tr><th>Ticket</th><th>About</th><th>State</th><th>Last message</th></tr></thead><tbody>{data.map((x) => <tr key={x.id}><td><Link href={`/admin/tickets/${x.id}`}>{x.subject}</Link><small>{[x.contact_name, x.email].filter(Boolean).join(", ")}</small></td><td data-l="About">{TICKET_CATEGORIES.find((c) => c.value === x.category)?.label || x.category.replace("_", " ")}</td><td data-l="State">{x.status === "resolved" ? <Pill tone="good">Done</Pill> : x.unread_by_admin ? <Pill tone="wait">For you</Pill> : <Pill>Waiting for them</Pill>}</td><td data-l="Last message">{ago(x.updated_at)}</td></tr>)}</tbody></table>
            : <None title={t ? `Nothing matches “${q}”` : show ? "Nothing here" : "Every ticket has its answer"}>{t ? "Try one word of the subject, or the email." : undefined}</None>}
          <Pages base="/admin/tickets" page={page} size={SIZE} total={count || 0} keep={{ q, show }} />
        </Sheet>
      </div>
      <Sheet title="Saved answers" sub="For questions that come back. You can change one before you send it." action={<Act act="replies.save" className="btn slim" ask={{ title: "New saved answer", fields: [{ name: "title", label: "Short name", need: true, long: 60 }, { name: "body", label: "Answer", type: "area", rows: 6, need: true }], yes: "Keep it" }}>Add one</Act>}>
        {saved.length ? <ul className="talk">{saved.map((r) => <li key={r.id} style={{ maxWidth: "none" }}><b>{r.title}</b><br />{r.body}<small><Act act="replies.save" data={{ id: r.id }} className="link" ask={{ title: "Change this answer", fields: [{ name: "title", label: "Short name", need: true, long: 60, value: r.title }, { name: "body", label: "Answer", type: "area", rows: 6, need: true, value: r.body }], yes: "Save" }}>Change</Act> <Act act="replies.remove" data={{ id: r.id }} className="link" ask={{ title: `Remove “${r.title}”?`, yes: "Remove it", tone: "bad" }}>Remove</Act></small></li>)}</ul> : <p className="quiet">None yet. A good first one is how to allow the microphone in Chrome.</p>}
      </Sheet>
    </Page>
  );
}
