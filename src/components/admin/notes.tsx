import type { Ctx } from "@/lib/admin";
import { ago } from "@/lib/admin/ist";
import { Act, Form } from "./act";
import { Sheet } from "./ui";
/** What the team wrote about a person, a ticket or a site. They never see it. */
export async function Notes({ admin, about, title = "Team notes" }: { admin: Ctx["admin"]; about: string; title?: string }) {
  const { data } = await admin.from("admin_notes").select("*").eq("about", about).order("created_at", { ascending: false }).limit(30);
  return (
    <Sheet title={title} sub="Only the team sees these.">
      {Boolean(data?.length) && <ul className="talk" style={{ marginBottom: 14 }}>{data!.map((n) => <li key={n.id} className="note">{n.body}<small>{n.by_email}, {ago(n.created_at)} <Act act="note.remove" data={{ id: n.id }} className="link" ask={{ title: "Remove this note?", yes: "Remove it", tone: "bad" }}>Remove</Act></small></li>)}</ul>}
      <Form key={data?.length || 0} act="note.add" data={{ about }} yes="Keep note" fields={[{ name: "body", label: "New note", type: "area", rows: 2, need: true }]} />
    </Sheet>
  );
}
