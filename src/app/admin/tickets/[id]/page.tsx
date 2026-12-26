import Link from "next/link";
import { notFound } from "next/navigation";
import { admit, TICKET_CATEGORIES } from "@/lib/admin";
import { MODES, ORG_PLANS, type InterviewMode, type OrgPlan } from "@/lib/config";
import { siteSettings } from "@/lib/site-settings";
import { ticketRef } from "@/lib/ticket-mail";
import { ago, dayTime, fullDay, inr } from "@/lib/admin/ist";
import { PURPOSE } from "@/lib/admin/refund";
import { Act } from "@/components/admin/act";
import { Notes } from "@/components/admin/notes";
import { PayState } from "@/components/admin/pay-bits";
import { Reply } from "@/components/admin/reply";
import { Facts, Page, Pill, Sheet } from "@/components/admin/ui";

export default async function Ticket({ params }: { params: Promise<{ id: string }> }) {
  const { admin } = await admit(), { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: t } = await admin.from("support_tickets").select("*").eq("id", id).maybeSingle();
  if (!t) notFound();
  const none = "00000000-0000-0000-0000-000000000000", [{ data: talk }, { data: p }, { data: iv }, { data: pays }, { data: org }, { saved_replies: saved }] = await Promise.all([
    admin.from("ticket_messages").select("id, is_admin, body, created_at, source").eq("ticket_id", id).order("created_at"), admin.from("profiles").select("full_name, credits_audio, credits_video, blocked").eq("id", t.user_id || none).maybeSingle(),
    t.interview_id ? admin.from("interviews").select("id, mode, status, overall_score, paid, price_inr").eq("id", t.interview_id).maybeSingle() : Promise.resolve({ data: null }), admin.from("payments").select("*").eq("user_id", t.user_id || none).order("created_at", { ascending: false }).limit(5),
    t.org_id ? admin.from("organizations").select("id, name, plan, status, cancel_at, pending_plan, pending_effective").eq("id", t.org_id).maybeSingle() : Promise.resolve({ data: null }), siteSettings(),
  ]);
  const about = TICKET_CATEGORIES.find((c) => c.value === t.category)?.label || (t.category === "plan_change" ? "Plan change" : t.category === "cancellation" ? "Wants to cancel" : t.category);
  return (
    <Page back={["/admin/tickets", "Tickets"]} title={t.subject} sub={<>Number {ticketRef(id)}, {about.toLowerCase()}, {t.source === "email" ? "by email" : "from the Help page"}, {ago(t.created_at)} {t.status === "resolved" ? <Pill tone="good">Done</Pill> : t.unread_by_admin ? <Pill tone="wait">For you</Pill> : <Pill>Waiting for them</Pill>}</>}>
      <div className="cols">
        <div className="stack">
          <Sheet><ul className="talk">{(talk || []).map((m) => <li key={m.id} className={m.is_admin ? "us" : undefined}>{m.body}<small>{m.is_admin ? "Proveo" : t.contact_name || p?.full_name || t.email}, {dayTime(m.created_at)}</small></li>)}</ul></Sheet>
          <Sheet><Reply id={id} saved={saved} email={t.email} done={t.status === "resolved"} /></Sheet>
          <Notes admin={admin} about={`ticket:${id}`} />
        </div>
        <div className="stack">
          <Sheet title={p?.full_name || t.contact_name || t.email || "Someone"} action={t.user_id ? <Link className="link" href={`/admin/customers/${t.user_id}`}>Open their page</Link> : undefined}><Facts of={[["Email", t.email], t.user_id ? ["Prepaid", `${p?.credits_video ?? 0} video, ${p?.credits_audio ?? 0} audio`] : ["Account", "None with this email"], p?.blocked ? ["Access", "Blocked", true] : null]} /></Sheet>
          {iv && <Sheet title="The interview" action={<Link className="link" href={`/admin/interviews/${iv.id}`}>Open</Link>}><p>{MODES[iv.mode as InterviewMode].label}, {iv.status === "completed" ? `scored ${iv.overall_score ?? "nothing"}` : "not finished"}, {iv.price_inr ? (iv.paid ? "paid" : "not paid") : "free"}</p></Sheet>}
          {Boolean(pays?.length) && <Sheet title="Latest payments" action={<Link className="link" href={`/admin/payments?q=${encodeURIComponent(t.email || "")}`}>All</Link>}><ul className="line">{pays!.map((x) => <li key={x.id}>{inr(x.amount_inr)}, {PURPOSE[x.purpose] || x.purpose} <PayState p={x} /><small>{dayTime(x.created_at)}</small></li>)}</ul></Sheet>}
          {org && <Sheet title={org.name} action={<Link className="link" href={`/admin/employers/orgs/${org.id}`}>Open workspace</Link>} sub={`${ORG_PLANS[org.plan as OrgPlan]?.label}, ${org.status}`}>
            {t.kind === "plan_change" && (org.pending_plan ? <div className="form"><p>A change to {ORG_PLANS[org.pending_plan as OrgPlan]?.label} is planned for {fullDay(org.pending_effective)}. It happens even if you do nothing.</p><Act act="org.change" data={{ id: org.id, change: { clearPending: true }, done: "Plan change withdrawn" }} ask={{ title: "Withdraw the plan change?", yes: "Withdraw it" }}>Withdraw the change</Act></div> : <p className="quiet">No plan change is planned any more.</p>)}
            {t.kind === "cancellation" && <div className="form"><p>{org.cancel_at ? `They keep access until ${fullDay(org.cancel_at)}, then the workspace closes.` : "No cancellation is planned."}</p><div className="acts">{org.cancel_at && org.status === "active" && <Act act="org.change" className="btn main" data={{ id: org.id, change: { retain: true }, done: "Kept. The cancellation is gone" }} ask={{ title: "They are staying?", text: "This clears the cancellation and closes the ticket.", yes: "Keep the workspace" }}>They are staying</Act>}{org.status === "active" ? <Act act="org.change" className="btn bad" data={{ id: org.id, change: { deactivate: true }, done: "Workspace closed" }} ask={{ title: "Close the workspace now?", text: "Nobody there can start new work. You can open it again.", yes: "Close it", tone: "bad" }}>Close now</Act> : <Act act="org.change" data={{ id: org.id, change: { activate: true }, done: "Workspace open again" }}>Open again</Act>}</div></div>}
          </Sheet>}
        </div>
      </div>
    </Page>
  );
}
