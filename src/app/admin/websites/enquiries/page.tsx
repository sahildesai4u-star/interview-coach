import { admit } from "@/lib/admin";
import { ago } from "@/lib/admin/ist";
import { Act } from "@/components/admin/act";
import { Filter, None, Page, Pill, Sheet, type Tone } from "@/components/admin/ui";

/** What to call someone on a button: "Dr. Leela Namuna" is Leela, not Dr. */
const firstName = (n: string) => n.trim().replace(/^((dr|mr|mrs|ms|miss|prof|shri|smt|er|ca|adv)\.?\s+)+/i, "").split(/\s+/)[0] || "them";
const STEPS: [string, string, Tone][] = [["new", "New", "wait"], ["contacted", "Contacted", "calm"], ["won", "Won", "good"], ["closed", "Closed", "calm"]];
export default async function Enquiries({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { admin } = await admit(), show = (await searchParams).show || "", { data } = await admin.from("studio_enquiries").select("*").order("created_at", { ascending: false }).limit(300);
  const all = (data || []).map((e) => ({ ...e, status: String(e.status || "new") })), list = show ? all.filter((e) => e.status === show) : all.filter((e) => e.status !== "closed"), { data: notes } = list.length ? await admin.from("admin_notes").select("*").in("about", list.slice(0, 100).map((e) => `enquiry:${e.id}`)).order("created_at", { ascending: false }) : { data: [] };
  return (
    <Page title="Studio enquiries" sub="People who filled in the form on studio.proveo.in for a website made by you.">
      <div className="bar" style={{ marginBottom: 0 }}><Filter base="/admin/websites/enquiries" name="show" now={show} of={[["", "Open"], ...STEPS.map(([k, l]): [string, string, number] => [k, l, all.filter((e) => e.status === k).length])]} /></div>
      {list.length ? list.map((e) => { const st = STEPS.find((x) => x[0] === e.status) || STEPS[0]; return (
        <Sheet key={e.id} title={<>{e.business || e.name} <Pill tone={st[2]}>{st[1]}</Pill></>} sub={`${e.name}, ${ago(e.created_at)}. Wants: ${(e.needs || []).join(", ").toLowerCase() || "not said"}.`}>
          {e.message && <p style={{ whiteSpace: "pre-wrap", maxWidth: "75ch" }}>{e.message}</p>}
          <div className="acts" style={{ marginTop: 14 }}>
            <a className="btn main" href={`mailto:${e.email}?subject=${encodeURIComponent("Your enquiry to Proveo Studio")}`}>Email {firstName(e.name)}</a>{e.phone && <a className="btn" href={`tel:${String(e.phone).replace(/\s/g, "")}`}>Call {e.phone}</a>}
            {STEPS.filter((x) => x[0] !== e.status).map(([k, l]) => <Act key={k} act="enquiry.move" data={{ id: e.id, status: k }} className="btn slim">{k === "new" ? "Back to new" : l}</Act>)}
            <Act act="note.add" data={{ about: `enquiry:${e.id}` }} className="link" ask={{ title: "Add a note", fields: [{ name: "body", label: "Note", type: "area", need: true }], yes: "Keep note" }}>Add a note</Act>
          </div>
          {notes?.filter((n) => n.about === `enquiry:${e.id}`).map((n) => <ul className="talk" key={n.id} style={{ marginTop: 12 }}><li className="note">{n.body}<small>{n.by_email}, {ago(n.created_at)}</small></li></ul>)}
        </Sheet>); }) : <Sheet flat><None title="No enquiries here">New ones come from the form on studio.proveo.in, and by email to support.</None></Sheet>}
    </Page>
  );
}
