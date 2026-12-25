import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ReplyBox } from "@/components/support-forms";
import { StatusBadge } from "@/components/status-badge";
import { TicketThread } from "@/components/ticket-thread";

export const metadata = { title: "Support ticket · Proveo" };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/support");

  const { data: ticket } = await supabase.from("support_tickets").select("*").eq("id", id).maybeSingle();
  if (!ticket) notFound();
  const { data: messages } = await supabase
    .from("ticket_messages")
    .select("id, is_admin, body, created_at, source, author_email")
    .eq("ticket_id", id)
    .order("created_at");

  if (ticket.unread_by_user) {
    await createAdminClient().from("support_tickets").update({ unread_by_user: false }).eq("id", id);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/support" className="text-sm text-muted hover:text-ink">← All tickets</Link>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold">{ticket.subject}</h1>
        <StatusBadge status={ticket.status} />
      </div>
      <TicketThread messages={messages || []} viewer="user" />
      <ReplyBox endpoint={`/api/support/${id}`} />
    </div>
  );
}
