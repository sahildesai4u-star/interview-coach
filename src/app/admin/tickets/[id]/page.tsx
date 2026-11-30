import { notFound as __nf } from "next/navigation";
import { requireAdmin as __ra } from "@/lib/admin";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { ReplyBox } from "@/components/support-forms";
import { StatusBadge } from "@/components/status-badge";
import { TicketThread } from "@/components/ticket-thread";
import { ticketRef } from "@/lib/ticket-mail";
import { TICKET_CATEGORIES } from "@/lib/admin";
import { MODES, ORG_PLANS, type InterviewMode, type OrgPlan } from "@/lib/config";
import { fmtDate } from "@/lib/billing";
import TicketOrgActions from "./ticket-org-actions";

export default async function AdminTicket({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await __ra())) __nf();
  const admin = createAdminClient();
  const { data: ticket } = await admin.from("support_tickets").select("*").eq("id", id).maybeSingle();
  if (!ticket) notFound();

  const [{ data: messages }, { data: profile }, { data: interview }, { data: payments }] = await Promise.all([
    admin.from("ticket_messages").select("id, is_admin, body, created_at, source, author_email").eq("ticket_id", id).order("created_at"),
    admin.from("profiles").select("full_name, credits_audio, credits_video, blocked").eq("id", ticket.user_id || "00000000-0000-0000-0000-000000000000").maybeSingle(),
    ticket.interview_id
      ? admin.from("interviews").select("id, mode, status, overall_score, paid, price_inr, created_at").eq("id", ticket.interview_id).maybeSingle()
      : Promise.resolve({ data: null }),
    admin.from("payments").select("amount_inr, status, purpose, provider_payment_id, created_at").eq("user_id", ticket.user_id || "00000000-0000-0000-0000-000000000000").order("created_at", { ascending: false }).limit(5),
  ]);

  const { data: org } = ticket.org_id
    ? await admin.from("organizations").select("id, name, plan, status, cancel_at, pending_plan, pending_effective, period_end").eq("id", ticket.org_id).maybeSingle()
    : { data: null };

  if (ticket.unread_by_admin) await admin.from("support_tickets").update({ unread_by_admin: false }).eq("id", id);
  const category = TICKET_CATEGORIES.find((c) => c.value === ticket.category)?.label || (ticket.category === "plan_change" ? "Plan change" : ticket.category === "cancellation" ? "Cancellation request" : ticket.category);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <Link href="/admin/tickets" className="text-sm text-muted hover:text-ink">← Tickets</Link>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{ticket.subject}</h2>
            <p className="text-sm text-muted">#{ticketRef(id)} · {ticket.source === "email" ? "opened by email · " : ""}{category} · opened {new Date(ticket.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
          </div>
          <StatusBadge status={ticket.status} />
        </div>
        <TicketThread messages={messages || []} viewer="admin" />
        <ReplyBox endpoint={`/api/admin/tickets/${id}`} admin currentStatus={ticket.status === "open" ? "in_progress" : ticket.status} />
      </div>

      <aside className="card h-fit space-y-3 text-sm">
        <h3 className="font-semibold">Customer</h3>
        <p>{profile?.full_name || ticket.contact_name || "—"}{!ticket.user_id && <span className="chip ml-2">No account</span>}<br /><span className="text-muted">{ticket.email}</span></p>
        <p className="text-xs">Credits: {profile?.credits_audio ?? 0} audio · {profile?.credits_video ?? 0} video{profile?.blocked && <b className="text-red-600"> · BLOCKED</b>}</p>
        <Link href={`/admin/customers?q=${encodeURIComponent(ticket.email || "")}`} className="btn-ghost w-full !py-1.5">Open customer & actions</Link>
        {org && ticket.kind && (
          <div className="space-y-2 border-t border-line pt-3">
            <p className="font-semibold">Employer workspace</p>
            <p className="text-xs">
              <Link href={`/admin/employers/orgs/${org.id}`} className="font-semibold text-brand">{org.name}</Link><br />
              {ORG_PLANS[org.plan as OrgPlan]?.label} · {org.status}<br />
              Next due {fmtDate(org.period_end)}
              {org.pending_plan && <><br />Queued: {ORG_PLANS[org.pending_plan as OrgPlan]?.label} from {fmtDate(org.pending_effective)}</>}
              {org.cancel_at && <><br /><b className="text-red-600">Access ends {fmtDate(org.cancel_at)}</b></>}
            </p>
            <TicketOrgActions orgId={org.id} kind={ticket.kind} active={org.status === "active"} hasPending={Boolean(org.pending_plan)} cancelling={Boolean(org.cancel_at)} />
          </div>
        )}
        {interview && (
          <div className="border-t border-line pt-3">
            <p className="font-semibold">Linked interview</p>
            <p className="text-xs text-muted">
              {MODES[interview.mode as InterviewMode].label} · {interview.status} · score {interview.overall_score ?? "–"} · {interview.price_inr ? (interview.paid ? "paid" : "NOT paid") : "free"}
            </p>
          </div>
        )}
        <div className="border-t border-line pt-3">
          <p className="font-semibold">Recent payments</p>
          {!payments?.length && <p className="text-xs text-muted">None</p>}
          {payments?.map((p, i) => (
            <p key={i} className="text-xs">₹{p.amount_inr} · {p.purpose} · <b>{p.status}</b>{p.provider_payment_id ? ` · ${p.provider_payment_id}` : ""}</p>
          ))}
        </div>
      </aside>
    </div>
  );
}
