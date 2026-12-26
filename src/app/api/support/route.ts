import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { TICKET_CATEGORIES } from "@/lib/admin";
import { notifySupport } from "@/lib/ticket-mail";
import { allow, tooMany } from "@/lib/rate-limit";

// Customer creates a support ticket.
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`support:${user.id}`, 5, 600)) return tooMany();
  const body = (await request.json().catch(() => ({}))) as { subject?: string; category?: string; message?: string; interviewId?: string };

  const subject = String(body.subject || "").trim().slice(0, 140);
  const message = String(body.message || "").trim().slice(0, 4000);
  const category = TICKET_CATEGORIES.some((c) => c.value === body.category) ? body.category : "other";
  if (subject.length < 3 || message.length < 5) {
    return NextResponse.json({ error: "Please add a short subject and describe the issue." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { count } = await admin
    .from("support_tickets")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .neq("status", "resolved");
  if ((count || 0) >= 5) {
    return NextResponse.json({ error: "You already have 5 open tickets. We'll reply soon, so please add to an existing one." }, { status: 429 });
  }

  let interviewId: string | null = null;
  if (body.interviewId) {
    const { data } = await admin.from("interviews").select("id, user_id").eq("id", body.interviewId).maybeSingle();
    if (data?.user_id === user.id) interviewId = data.id;
  }

  const { data: ticket, error } = await admin
    .from("support_tickets")
    .insert({ user_id: user.id, email: user.email, subject, category, interview_id: interviewId })
    .select("id, email_token, subject, email")
    .single();
  if (error) return NextResponse.json({ error: "Couldn't create your ticket." }, { status: 500 });

  await admin.from("ticket_messages").insert({ ticket_id: ticket.id, author_id: user.id, is_admin: false, body: message, author_email: user.email });
  const { data: prof } = await admin.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  await notifySupport({ ...ticket, contact_name: prof?.full_name || null }, message, "new");
  return NextResponse.json({ id: ticket.id });
}
