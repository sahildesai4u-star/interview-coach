import Link from "next/link";
import { admit } from "@/lib/admin";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { ago, inr } from "@/lib/admin/ist";
import { Act, Form } from "@/components/admin/act";
import { Tabs } from "@/components/admin/employer-tabs";
import { None, Page, Pill, Sheet, type Tone } from "@/components/admin/ui";

const STEP: Record<string, [string, Tone]> = { new: ["New", "wait"], contacted: ["Contacted", "calm"], in_discussion: ["Talking", "calm"], not_going_ahead: ["Not going ahead", "calm"], approved: ["Approved", "good"] };
export default async function Requests() {
  const { admin, level } = await admit(), { data } = await admin.from("employer_requests").select("*").order("created_at", { ascending: false }).limit(100);
  return (
    <Page title="Access requests" sub="Companies that asked for a workspace. Approving one opens it and invites the person."><Tabs now="requests" />
      {data?.length ? data.map((r) => { const st = STEP[r.status] || STEP.new; return (
        <Sheet key={r.id} title={<>{r.company} <Pill tone={st[1]}>{st[0]}</Pill></>} sub={[r.contact_name, r.team_size && `${r.team_size} people`, r.hiring_volume && `hires ${r.hiring_volume.toLowerCase()}`, ago(r.created_at)].filter(Boolean).join(", ")}>
          {r.message && <p style={{ maxWidth: "75ch", marginBottom: 14 }}>{r.message}</p>}
          <div className="acts" style={{ marginBottom: 16 }}>
            {r.org_id ? <Link className="btn" href={`/admin/employers/orgs/${r.org_id}`}>Open workspace</Link> : level === "super" && <Act act="request.approve" data={{ id: r.id }} className="btn main" ask={{ title: `Open a workspace for ${r.company}?`, text: `${r.contact_name} becomes the owner and gets an invitation at ${r.email}.`, fields: [{ name: "plan", label: "Plan", type: "select", value: "trial", options: (Object.keys(ORG_PLANS) as OrgPlan[]).map((k): [string, string] => [k, `${ORG_PLANS[k].label}${ORG_PLANS[k].priceInr ? `, ${inr(ORG_PLANS[k].priceInr)} a ${ORG_PLANS[k].period}` : ""}`]) }], yes: "Open workspace" }}>Approve</Act>}
            <a className="btn" href={`mailto:${r.email}`}>Email</a>{r.phone && <a className="btn" href={`tel:${String(r.phone).replace(/\s/g, "")}`}>Call {r.phone}</a>}
            {!r.org_id && Object.entries(STEP).filter(([k]) => k !== r.status && k !== "approved" && k !== "new").map(([k, [l]]) => <Act key={k} act="request.move" data={{ id: r.id, status: k }} className="btn slim">{l}</Act>)}
          </div>
          <Form act="request.note" data={{ id: r.id }} yes="Keep note" fields={[{ name: "note", label: "Team note", type: "area", rows: 2, value: r.admin_notes || "" }]} />
        </Sheet>); }) : <Sheet flat><None title="No requests yet">They come from the form on the employers page.</None></Sheet>}
    </Page>
  );
}
