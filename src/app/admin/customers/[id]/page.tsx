import Link from "next/link";
import { notFound } from "next/navigation";
import { admit } from "@/lib/admin";
import { MODES, type InterviewMode } from "@/lib/config";
import { ago, dayTime, fullDay, inr } from "@/lib/admin/ist";
import { sayLog } from "@/lib/admin/say-log";
import { PURPOSE } from "@/lib/admin/refund";
import { sourceName } from "@/lib/admin/names";
import { Act } from "@/components/admin/act";
import { Notes } from "@/components/admin/notes";
import { RefundButton, PayState, SeeButton } from "@/components/admin/pay-bits";
import { Facts, None, Page, Pill, Say, Sheet } from "@/components/admin/ui";

export default async function Person({ params }: { params: Promise<{ id: string }> }) {
  const { admin, level } = await admit(), { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: p } = await admin.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();
  const [{ data: ivs }, { data: pays }, { data: tickets }, { data: did }, { data: mails }, { data: org }] = await Promise.all([
    admin.from("interviews").select("id, mode, status, overall_score, paid, price_inr, created_at, org_id").eq("user_id", id).order("created_at", { ascending: false }).limit(25),
    admin.from("payments").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(25),
    admin.from("support_tickets").select("id, subject, status, updated_at").eq("user_id", id).order("updated_at", { ascending: false }).limit(10),
    admin.from("admin_actions").select("id, action, details, created_at").eq("target_user", id).order("created_at", { ascending: false }).limit(12),
    admin.from("email_log").select("id, subject, status, created_at").eq("to_email", String(p.email || "-")).order("created_at", { ascending: false }).limit(8),
    admin.from("org_members").select("org_id, role").eq("user_id", id).limit(1),
  ]);
  const boss = level === "super", pass = p.pass_until && Date.parse(p.pass_until) > Date.now() && p.pass_reports > 0, spent = (pays || []).filter((x) => x.status === "paid").reduce((n, x) => n + x.amount_inr, 0);
  return (
    <Page back={["/admin/customers", "People"]} title={p.full_name || p.email || "No name yet"} sub={<>{p.email} {p.blocked && <Pill tone="bad">Blocked</Pill>} {p.is_admin && <Pill tone="wait">Admin</Pill>}</>}
      actions={<><Act act="person.write" data={{ id }} className="btn main" ask={{ title: `Write to ${p.full_name || p.email}`, text: "It goes out by email from support, and their answer comes back as a ticket.", fields: [{ name: "subject", label: "Subject", need: true, long: 140 }, { name: "body", label: "Message", type: "area", rows: 6, need: true, long: 4000 }], yes: "Send it" }}>Write to them</Act><SeeButton id={id} who={p.full_name || p.email} /></>}>
      {org?.length ? <Say>This person works in an <Link className="link" href={`/admin/employers/orgs/${org[0].org_id}`}>employer workspace</Link> as {org[0].role}.</Say> : null}
      <Sheet><Facts of={[["Preparing for", p.target_role || "Not said"], ["Prepaid", `${p.credits_video ?? 0} video, ${p.credits_audio ?? 0} audio`], ["Week Pass", pass ? <>{p.pass_reports} reports left<small>until {fullDay(p.pass_until)}</small></> : "None"], ["Paid so far", inr(spent)], ["Name on their CV", p.identity_name || "Not read yet"], ["CVs this month", `${p.cv_uploads_30d ?? 0} of 5`], ["Joined", <>{fullDay(p.created_at)}<small>{sourceName(p.signup_source)}</small></>], ["Emails", p.email_optout ? "Said no to reminders" : "Gets reminders"]]} /></Sheet>
      <div className="cols">
        <div className="stack">
          <Sheet flat title="Interviews">{ivs?.length ? <table className="tbl stackable"><thead><tr><th>Interview</th><th>Score</th><th>Report</th><th /></tr></thead><tbody>{ivs.map((i) => <tr key={i.id}><td><Link href={`/admin/interviews/${i.id}`}>{MODES[i.mode as InterviewMode]?.label || i.mode}</Link><small>{dayTime(i.created_at)}</small></td><td data-l="Score">{i.status === "completed" ? (i.overall_score ?? "Kept by the employer") : <Pill tone="wait">Not finished</Pill>}</td><td data-l="Report">{i.org_id ? "For an employer" : !i.price_inr ? "Free" : i.paid ? <Pill tone="good">Open</Pill> : <Pill>Locked</Pill>}</td><td><div className="acts">{i.status === "completed" && i.price_inr > 0 && !i.paid && !i.org_id && <Act act="interview.free" data={{ id: i.id }} className="btn slim" ask={{ title: "Open this report for free?", text: `They would pay ${inr(i.price_inr)} for it.`, yes: "Open it" }}>Open for free</Act>}</div></td></tr>)}</tbody></table> : <None title="No interviews yet" />}</Sheet>
          <Sheet flat title="Payments">{pays?.length ? <table className="tbl stackable"><thead><tr><th>What</th><th className="r">Amount</th><th>State</th><th /></tr></thead><tbody>{pays.map((x) => <tr key={x.id}><td><b>{PURPOSE[x.purpose] || x.purpose}</b><small>{dayTime(x.created_at)}</small></td><td className="r" data-l="Amount">{inr(x.amount_inr)}</td><td data-l="State"><PayState p={x} /></td><td><div className="acts">{x.status === "paid" && boss && <RefundButton p={x} who={p.email} />}</div></td></tr>)}</tbody></table> : <None title="No payments yet" />}</Sheet>
        </div>
        <div className="stack">
          <Sheet title="Help this person"><div className="acts" style={{ alignItems: "stretch" }}>
            <Act act="person.credits" data={{ id }} ask={{ title: "Give free interviews", fields: [{ name: "mode", label: "Which kind", type: "choice", options: [["video", "Video"], ["audio", "Audio"]] }, { name: "count", label: "How many", type: "choice", options: [["1", "1"], ["2", "2"], ["3", "3"], ["5", "5"]] }, { name: "note", label: "Why (for the log)", place: "For example: the first one failed" }], yes: "Give them" }}>Give interviews</Act>
            <Act act="person.pass" data={{ id }} ask={{ title: "Give a Week Pass", text: "It adds to what they have.", fields: [{ name: "days", label: "Days", type: "number", value: 7, min: 1, max: 60 }, { name: "reports", label: "Reports", type: "number", value: 10, min: 1, max: 30 }, { name: "note", label: "Why (for the log)" }], yes: "Give the pass" }}>Give a pass</Act>
            <Act act="person.name" data={{ id }} ask={{ title: "Clear the name lock?", text: `The account is tied to the name on the first CV: ${p.identity_name || "none yet"}. Their next CV sets a new one.`, yes: "Clear it" }} disabled={!p.identity_name}>Clear name lock</Act>
            <Act act="person.cv" data={{ id }}>Reset CV limit</Act>
          </div></Sheet>
          <Notes admin={admin} about={`person:${id}`} />
          {Boolean(tickets?.length) && <Sheet title="Tickets"><ul className="line">{tickets!.map((t) => <li key={t.id}><Link className="link" href={`/admin/tickets/${t.id}`}>{t.subject}</Link><small>{t.status.replace("_", " ")}, {ago(t.updated_at)}</small></li>)}</ul></Sheet>}
          {Boolean(mails?.length) && <Sheet title="Emails they got"><ul className="line">{mails!.map((m) => <li key={m.id}>{m.subject}<small>{m.status === "sent" ? "sent" : "didn't go out"}, {ago(m.created_at)}</small></li>)}</ul></Sheet>}
          {Boolean(did?.length) && <Sheet title="What the team did"><ul className="line">{did!.map((a) => { const x = sayLog(a); return <li key={a.id}>{x.title}{x.more && `: ${x.more}`}<small>{ago(a.created_at)}</small></li>; })}</ul></Sheet>}
          {!p.is_admin && <Sheet title="Account"><div className="acts">
            {p.blocked ? <Act act="person.block" data={{ id, on: false }}>Unblock</Act> : <Act act="person.block" data={{ id, on: true }} className="btn bad" ask={{ title: "Block this person?", text: "They can sign in, but can't start interviews or tests. You can undo this.", fields: [{ name: "note", label: "Why (for the log)", need: true }], yes: "Block", tone: "bad" }}>Block</Act>}
            <a className="btn" href={`/api/admin/export?what=person&id=${id}`} download>Copy of their data</a>
            {boss && <Act act="person.delete" data={{ id }} className="btn bad" ask={{ title: "Delete this account for good?", points: ["The sign-in, CV files, interviews, reports and tests are deleted", "Payments and tickets go with them", "It can't be undone"], fields: [{ name: "note", label: "Why (for the log)", place: "They asked by email" }], word: "DELETE", yes: "Delete for good", tone: "bad" }}>Delete account</Act>}
          </div></Sheet>}
        </div>
      </div>
    </Page>
  );
}
