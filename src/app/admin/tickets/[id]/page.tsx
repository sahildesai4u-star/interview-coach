import { notFound as __nf } from "next/navigation";
import { requireAdmin as __ra } from "@/lib/admin";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { ReplyBox } from "@/components/support-forms";
import { StatusBadge } from "@/components/status-badge";
import { TicketThread } from "@/components/ticket-thread";
import { TICKET_CATEGORIES } from "@/lib/admin";
import { MODES, type InterviewMode } from "@/lib/config";

export default async function AdminTicket({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await __ra())) __nf();
  const admin = createAdminClient();
  const { data: ticket } = await admin.from("support_tickets").select("*").eq("id", id).maybeSingle();
  if (!ticket) notFound();

  const [{ data: messages }, { data: profile }, { data: interview }, { data: payments }] = await Promise.all([
    admin.from("ticket_messages").select("id, is_admin, body, created_at").eq("ticket_id", id).order("created_at"),
    admin.from("profiles").select("full_name, credits_audio, credits_video, blocked").eq("id", ticket.user_id).maybeSingle(),
    ticket.interview_id
      ? admin.from("interviews").select("id, mode, status, overall_score, paid, price_inr, created_at").eq("id", ticket.interview_id).maybeSingle()
      : Promise.resolve({ data: null }),
    admin.from("payments").select("amount_inr, status, purpose, provider_payment_id, created_at").eq("user_id", ticket.user_id).order("created_at", { ascending: false }).limit(5),
  ]);

  if (ticket.unread_by_admin) await admin.from("support_tickets").update({ unread_by_admin: false }).eq("id", id);
  const category = TICKET_CATEGORIES.find((c) => c.value === ticket.category)?.label || ticket.category;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <Link href="/admin/tickets" className="text-sm text-muted hover:text-ink">← Tickets</Link>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{ticket.subject}</h2>
            <p className="text-sm text-muted">{category} · opened {new Date(ticket.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
          </div>
          <StatusBadge status={ticket.status} />
        </div>
        <TicketThread messages={messages || []} viewer="admin" />
        <ReplyBox endpoint={`/api/admin/tickets/${id}`} admin currentStatus={ticket.status === "open" ? "in_progress" : ticket.status} />
      </div>

      <aside className="card h-fit space-y-3 text-sm">
        <h3 className="font-semibold">Customer</h3>
        <p>{profile?.full_name || "—"}<br /><span className="text-muted">{ticket.email}</span></p>
        <p className="text-xs">Credits: {profile?.credits_audio ?? 0} audio · {profile?.credits_video ?? 0} video{profile?.blocked && <b className="text-red-600"> · BLOCKED</b>}</p>
        <Link href={`/admin/customers?q=${encodeURIComponent(ticket.email || "")}`} className="btn-ghost w-full !py-1.5">Open customer & actions</Link>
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
