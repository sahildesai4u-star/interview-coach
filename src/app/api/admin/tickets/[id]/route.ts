import { NextResponse } from "next/server";
import { requireAdmin, logAdminAction } from "@/lib/admin";
import { notifyCustomer } from "@/lib/ticket-mail";

// Admin replies to a ticket and/or changes its status.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const { admin, user } = ctx;

  const body = (await request.json().catch(() => ({}))) as { message?: string; status?: "open" | "in_progress" | "resolved" };
  const text = String(body.message || "").trim().slice(0, 4000);
  const status = ["open", "in_progress", "resolved"].includes(body.status || "") ? body.status : undefined;
  if (!text && !status) return NextResponse.json({ error: "Nothing to save." }, { status: 400 });

  const { data: ticket } = await admin.from("support_tickets").select("id, user_id, email, email_token, subject, contact_name").eq("id", id).maybeSingle();
  if (!ticket) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });

  const update: Record<string, unknown> = { updated_at: new Date().toISOString(), unread_by_admin: false };
  if (text) {
    await admin.from("ticket_messages").insert({ ticket_id: id, author_id: user.id, is_admin: true, body: text });
    update.unread_by_user = true;
    if (!status) update.status = "in_progress";
  }
  if (status) update.status = status;
  await admin.from("support_tickets").update(update).eq("id", id);
  // Email the reply so the customer sees it without signing in, and can answer by email.
  const mail = text ? await notifyCustomer(ticket, text, { hasAccount: Boolean(ticket.user_id) }) : null;

  await logAdminAction(admin, {
    adminId: user.id,
    action: text ? "ticket_reply" : "ticket_status",
    targetUser: ticket.user_id,
    targetEmail: ticket.email,
    details: { ticket: id, status: update.status },
  });
  return NextResponse.json({ ok: true, email: mail });
}
