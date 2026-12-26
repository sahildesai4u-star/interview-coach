import Link from "next/link";
import { admit } from "@/lib/admin";
import { ago, DAY, fullDay, within } from "@/lib/admin/ist";
import { Act } from "@/components/admin/act";
import { None, Page, Pill, Say, Sheet } from "@/components/admin/ui";
const KIND: Record<string, string> = { copy: "Wants a copy of their data", delete: "Wants their data deleted", correct: "Wants something corrected", other: "Something else" };
export default async function Privacy() {
  const { admin, level } = await admit(), { data } = await admin.from("privacy_requests").select("*").order("due_at", { ascending: true }).limit(200), open = (data || []).filter((r) => r.status === "open"), done = (data || []).filter((r) => r.status !== "open").sort((a, b) => String(b.closed_at).localeCompare(String(a.closed_at)));
  return (
    <Page title="Privacy requests" sub="People can ask what Proveo holds about them, have it corrected, or have it deleted. Proveo's privacy page says you aim to answer within 7 days."
      actions={<Act act="privacy.add" className="btn main" ask={{ title: "Note a request", fields: [{ name: "email", label: "Their email", type: "email", need: true }, { name: "kind", label: "What they want", type: "select", options: Object.entries(KIND) }, { name: "source", label: "How they asked", type: "choice", options: [["email", "Email"], ["ticket", "Ticket"], ["phone", "Phone"]] }, { name: "note", label: "Note", type: "area", rows: 2 }], yes: "Note it" }}>Note a request</Act>}>
      <Say>Someone with an account can delete it themselves, on their profile page. Those don&apos;t need you, and show in the <Link href="/admin/activity?show=safety" className="link">change log</Link>.</Say>
      {open.length ? open.map((r) => { const left = Date.parse(r.due_at) - Date.now(); return (
        <Sheet key={r.id} title={<>{KIND[r.kind] || r.kind} <Pill tone={left < 2 * DAY ? "bad" : "wait"}>Due {within(r.due_at)}</Pill></>} sub={`${r.email}, asked ${ago(r.created_at)} by ${r.source || "email"}. Answer by ${fullDay(r.due_at)}.`}>
          {r.note && <p style={{ marginBottom: 14 }}>{r.note}</p>}
          <div className="acts">
            {r.user_id && r.kind !== "delete" && <a className="btn main" href={`/api/admin/export?what=person&id=${r.user_id}`} download>Download their data</a>}
            {r.user_id && <Link className="btn" href={`/admin/customers/${r.user_id}`}>{r.kind === "delete" && level === "super" ? "Open their page to delete it" : "Open their page"}</Link>}
            <a className="btn" href={`mailto:${r.email}?subject=${encodeURIComponent("Your data at Proveo")}`}>Email them</a>
            <Act act="privacy.done" data={{ id: r.id }} className="btn good" ask={{ title: "Close this request?", fields: [{ name: "note", label: "What you did", need: true, place: "Sent a copy by email" }], yes: "Close it", tone: "good" }}>Done</Act>
          </div>
        </Sheet>); }) : <Sheet flat><None title="No open requests">Nobody is waiting for an answer about their data.</None></Sheet>}
      {done.length > 0 && <Sheet flat title="Closed"><table className="tbl stackable"><tbody>{done.map((r) => <tr key={r.id}><td><b>{KIND[r.kind] || r.kind}</b><small>{r.email}</small></td><td data-l="What was done">{r.note}</td><td data-l="Closed">{r.closed_at ? ago(r.closed_at) : ""}</td></tr>)}</tbody></table></Sheet>}
    </Page>
  );
}
