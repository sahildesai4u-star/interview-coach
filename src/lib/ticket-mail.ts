import "server-only";
import { sendEmail } from "@/lib/email";
import { words } from "@/lib/wording";

/** Where ticket notifications go (the team mailbox). */
export const SUPPORT_INBOX = (process.env.SUPPORT_INBOX || process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@proveo.in").trim().toLowerCase();
/** Domain whose mail is delivered to Brevo's inbound parser and posted to /api/inbound/email. */
export const INBOUND_DOMAIN = (process.env.INBOUND_EMAIL_DOMAIN || "reply.proveo.in").trim().toLowerCase();
/** Header on every ticket notification we send, so a forwarded copy is never turned into a new ticket. */
export const NOTIFY_HEADER = "X-Proveo-Ticket-Notice";

const site = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
export const ticketRef = (id: string) => id.replace(/-/g, "").slice(0, 6).toUpperCase();
export const replyAddress = (token: string) => `t-${token}@${INBOUND_DOMAIN}`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function wrap(lines: string[], message: string | null, link: { href: string; label: string } | null, footer: string) {
  const text = `${lines.join("\n\n")}\n${message === null ? "" : `\n----\n${message}\n----\n`}${link ? `\n${link.label}: ${link.href}\n` : ""}\n${footer}`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#0f1330;line-height:1.55">
${lines.map((l) => `<p>${esc(l)}</p>`).join("")}
${message === null ? "" : `<div style="border-left:3px solid #0d7a52;background:#eef1f5;padding:12px 16px;margin:16px 0;white-space:pre-wrap">${esc(message)}</div>`}
${link ? `<p><a href="${link.href}" style="display:inline-block;background:#14213d;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">${esc(link.label)}</a></p>` : ""}
<p style="font-size:12px;color:#566083">${esc(footer)}</p></div>`;
  return { text, html };
}

type T = { id: string; email_token: string; subject: string; email: string | null; contact_name?: string | null };

/** Tells the team mailbox about a new ticket or a new customer message. The answer is written in the admin console, not by replying. */
export async function notifySupport(t: T, message: string, kind: "new" | "reply", via: "web" | "email" = "web") {
  const who = t.contact_name ? `${t.contact_name} <${t.email}>` : t.email || "A customer";
  const { text, html } = wrap(
    [kind === "new" ? `New ticket from ${who}${via === "email" ? " (by email)" : ""}.` : `${who} replied${via === "email" ? " by email" : " on the website"}.`],
    message,
    { href: `${site()}/admin/tickets/${t.id}`, label: "Open the ticket" },
    "To answer, open the ticket and write your reply there. It is emailed to the customer. Replies to this email don't reach them.",
  );
  return sendEmail({
    to: SUPPORT_INBOX,
    subject: `[Proveo #${ticketRef(t.id)}] ${kind === "new" ? "" : "Re: "}${t.subject}`,
    text,
    html,
    replyTo: SUPPORT_INBOX,
    kind: "team",
    ref: t.id,
    headers: { [NOTIFY_HEADER]: t.id },
  });
}

/**
 * Emails the customer our reply. Replying to it by email adds their answer to the ticket.
 * An acknowledgement never repeats what was written: a sender's address can be forged, so the text could be anyone's.
 */
export async function notifyCustomer(t: T, message: string, opts: { hasAccount: boolean; acknowledgement?: boolean } = { hasAccount: true }) {
  if (!t.email) return "not_configured" as const;
  const first = t.contact_name ? `Hi ${t.contact_name.split(" ")[0]},` : "Hi,";
  const { text, html } = wrap(
    [first, await words(opts.acknowledgement ? "ticket.received" : "ticket.reply", { ticket: ticketRef(t.id) })],
    opts.acknowledgement ? null : message,
    opts.hasAccount ? { href: `${site()}/support/${t.id}`, label: "View the ticket" } : null,
    "You can reply to this email directly. Your reply goes straight to our support team.",
  );
  return sendEmail({
    to: t.email,
    subject: `[Proveo #${ticketRef(t.id)}] ${opts.acknowledgement ? "We've got your message" : `Re: ${t.subject}`}`,
    text,
    html,
    replyTo: replyAddress(t.email_token),
    kind: "ticket",
    ref: t.id,
    headers: { [NOTIFY_HEADER]: t.id },
  });
}
