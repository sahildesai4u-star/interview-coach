import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifySupport } from "@/lib/ticket-mail";

type Admin = ReturnType<typeof createAdminClient>;

/** Opens (or reuses) a support ticket for an employer plan change or cancellation, so admins see it in their queue. */
export async function raiseOrgTicket(
  admin: Admin,
  input: { userId: string; email: string | null; orgId: string; kind: "plan_change" | "cancellation"; subject: string; message: string; payload: Record<string, unknown> },
) {
  const { data: ticket } = await admin
    .from("support_tickets")
    .insert({ user_id: input.userId, email: input.email, subject: input.subject.slice(0, 140), category: input.kind, org_id: input.orgId, kind: input.kind, payload: input.payload })
    .select("id, email_token, subject, email")
    .single();
  if (!ticket) return null;
  await admin.from("ticket_messages").insert({ ticket_id: ticket.id, author_id: input.userId, is_admin: false, body: input.message.slice(0, 4000) });
  await notifySupport(ticket, input.message.slice(0, 4000), "new");
  return ticket.id as string;
}

/** Closes open plan-change or cancellation tickets of one kind for an organization. */
export async function resolveOrgTickets(admin: Admin, orgId: string, kind: "plan_change" | "cancellation") {
  await admin.from("support_tickets").update({ status: "resolved", unread_by_user: true, updated_at: new Date().toISOString() }).eq("org_id", orgId).eq("kind", kind).neq("status", "resolved");
}
