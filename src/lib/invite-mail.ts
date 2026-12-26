import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailConfigured, sendEmail } from "@/lib/email";

export type MailStatus = "sent" | "link_only" | "failed";

/** Company names and job titles are typed by employers and go out in our emails, so web addresses are taken out of them. */
const noLinks = (s: string) => s.replace(/\b(?:https?:\/\/|www\.)\S+/gi, "").replace(/[\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();

/**
 * Sends an invitation through Supabase Auth's "Invite user" email (our Brevo SMTP).
 * It works for people who don't have an account yet: the link signs them in and opens `path`.
 * People who already have an account can't be sent an invite email by Supabase; for them the status is
 * "link_only", they see the invitation on their dashboard, and the recruiter can copy the link.
 */
export async function sendInviteEmail(raw: { email: string; org: string; note: string; path: string; origin: string }): Promise<MailStatus> {
  const input = { ...raw, org: noLinks(raw.org) || "An employer", note: noLinks(raw.note) };
  // With a transactional email key (Brevo) the invitation reaches anyone, whether or not they already have an account:
  // the link opens the invitation and asks them to sign in or create a free account with that same address.
  if (emailConfigured()) {
    const link = `${input.origin}${input.path}`;
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const text = `${input.org} has invited you ${input.note}.\n\nOpen your invitation:\n${link}\n\nSign in, or create a free account, with this same email address. You don't need to upload anything.\n\nTeam Proveo`;
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:auto;color:#1b1b1b;line-height:1.55"><p><b>${esc(input.org)}</b> has invited you ${esc(input.note)}.</p><p><a href="${link}" style="display:inline-block;background:#14213d;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">Open my invitation</a></p><p style="font-size:14px;color:#555">Sign in, or create a free account, with this same email address. You don't need to upload anything.</p><p style="font-size:12px;color:#777">If the button doesn't work, copy this link into your browser:<br>${link}</p></div>`;
    const res = await sendEmail({ to: input.email, subject: `${input.org} has invited you on Proveo`, text, html, kind: "invite" });
    if (res === "sent") return "sent";
    console.error("Branded invite email failed, falling back to the sign-in mailer");
  }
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
  // Never build email links from the request's Host header (it can be forged): use the configured site address.
  void request;
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
}
