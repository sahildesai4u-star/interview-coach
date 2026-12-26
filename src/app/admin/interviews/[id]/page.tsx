import Link from "next/link";
import { notFound } from "next/navigation";
import { admit } from "@/lib/admin";
import { MODES } from "@/lib/config";
import { dayTime, inr } from "@/lib/admin/ist";
import { stopped, type Iv } from "@/lib/admin/stopped";
import { Act } from "@/components/admin/act";
import { PayState } from "@/components/admin/pay-bits";
import { Facts, Page, Say, Sheet } from "@/components/admin/ui";

export default async function Interview({ params }: { params: Promise<{ id: string }> }) {
  const { admin } = await admit(), { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await admin.from("interviews").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const i = data as Iv & { completed_at: string | null }, [{ data: p }, { data: pays }, { data: org }, { data: tickets }] = await Promise.all([
    admin.from("profiles").select("id, full_name, email").eq("id", i.user_id).maybeSingle(), admin.from("payments").select("*").eq("interview_id", id).order("created_at", { ascending: false }),
    i.org_id ? admin.from("organizations").select("id, name").eq("id", i.org_id).maybeSingle() : Promise.resolve({ data: null }), admin.from("support_tickets").select("id, subject").eq("interview_id", id).limit(5),
  ]);
  const qs = (i.questions || []) as { id: string; question?: string }[], said = i.answers || {}, st = i.status === "completed" ? null : stopped(i), who = p?.full_name || p?.email || "Someone";
  return (
    <Page back={["/admin/interviews", "Interviews"]} title={`${MODES[i.mode]?.label || i.mode}, ${who}`} sub={<><Link className="link" href={`/admin/customers/${i.user_id}`}>{who}</Link>, preparing for {i.target_role || "no role yet"}</>}
      actions={<>{st && qs.length > 0 && Object.values(said).some((a) => a.text?.trim()) && <Act act="interview.report" data={{ id }} className="btn main" ask={{ title: "Make this report now?", text: "The AI scores what was answered. It takes about a minute and costs around ₹4.", yes: "Make the report" }}>Make the report</Act>}{!st && i.price_inr > 0 && !i.paid && !i.org_id && <Act act="interview.free" data={{ id }} ask={{ title: "Open this report for free?", text: `They would pay ${inr(i.price_inr)} for it.`, yes: "Open it" }}>Open report for free</Act>}</>}>
      {st && <Say tone={st.tone}>{st.text}. {st.text.startsWith("Never") ? "They can start a new one. If they paid, give them a free interview from their page." : "Their answers are saved, and they can open it again to carry on."}</Say>}
      <Sheet><Facts of={[["Started", dayTime(i.created_at)], ["Finished", i.completed_at ? dayTime(i.completed_at) : "Not yet"], ["Score", i.overall_score ?? "None"], ["Price", i.price_inr ? inr(i.price_inr) : "Free"], ["Full report", i.org_id ? "Goes to the employer" : !i.price_inr || i.paid ? "Open" : "Locked"], org ? ["For", <Link key="o" className="link" href={`/admin/employers/orgs/${org.id}`}>{org.name}</Link>] : null, ["Answered", qs.length ? `${qs.filter((q) => said[q.id]?.text?.trim()).length} of ${qs.length}` : "No questions came"]]} /></Sheet>
      <div className="cols">
        <Sheet title="Questions" sub="Their answers and report stay private to them. This only shows what was answered.">{qs.length ? <ul className="line">{qs.map((q, n) => <li key={q.id}>{q.question || `Question ${n + 1}`}<small>{said[q.id]?.text?.trim() ? "Answered" : "No answer"}</small></li>)}</ul> : <p className="quiet">The AI never sent any.</p>}</Sheet>
        <div className="stack">
          {Boolean(pays?.length) && <Sheet title="Payments"><ul className="line">{pays!.map((x) => <li key={x.id}><b>{inr(x.amount_inr)}</b> <PayState p={x} /><small>{dayTime(x.created_at)}</small></li>)}</ul></Sheet>}
          {Boolean(tickets?.length) && <Sheet title="Tickets about it"><ul className="line">{tickets!.map((t) => <li key={t.id}><Link className="link" href={`/admin/tickets/${t.id}`}>{t.subject}</Link></li>)}</ul></Sheet>}
        </div>
      </div>
    </Page>
  );
}
