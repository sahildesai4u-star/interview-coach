import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifySupport } from "@/lib/ticket-mail";
import { allow, tooMany } from "@/lib/rate-limit";

// Customer replies on their own ticket (re-opens it if it was resolved).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`supreply:${user.id}`, 10, 600)) return tooMany();
  const { message } = (await request.json().catch(() => ({}))) as { message?: string };
  const text = String(message || "").trim().slice(0, 4000);
  if (!text) return NextResponse.json({ error: "Please write a message." }, { status: 400 });

  const admin = createAdminClient();
  const { data: ticket } = await admin.from("support_tickets").select("id, user_id, email_token, subject, email, contact_name").eq("id", id).maybeSingle();
  if (!ticket || ticket.user_id !== user.id) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });

  await admin.from("ticket_messages").insert({ ticket_id: id, author_id: user.id, is_admin: false, body: text, author_email: user.email });
  await admin
    .from("support_tickets")
    .update({ status: "open", unread_by_admin: true, unread_by_user: false, updated_at: new Date().toISOString() })
    .eq("id", id);
  await notifySupport(ticket, text, "reply");
  return NextResponse.json({ ok: true });
}
