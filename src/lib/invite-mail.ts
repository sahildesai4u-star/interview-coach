import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type MailStatus = "sent" | "link_only" | "failed";

/**
 * Sends an invitation through Supabase Auth's "Invite user" email (our Brevo SMTP).
 * It works for people who don't have an account yet: the link signs them in and opens `path`.
 * People who already have an account can't be sent an invite email by Supabase; for them the status is
 * "link_only", they see the invitation on their dashboard, and the recruiter can copy the link.
 */
export async function sendInviteEmail(input: { email: string; org: string; note: string; path: string; origin: string }): Promise<MailStatus> {
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.inviteUserByEmail(input.email, {
    redirectTo: `${input.origin}${input.path}`,
    data: { invite_org: input.org, invite_note: input.note, invite_path: input.path },
  });
  if (!error) return "sent";
  const msg = (error.message || "").toLowerCase();
  if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) return "link_only";
  console.error("Invite email failed", error.status, error.message);
  return "failed";
}

/** The site's public origin for links in emails (falls back to the request's own origin). */
export function siteOrigin(request: Request) {
  return (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
}
