import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { INBOUND_DOMAIN, NOTIFY_HEADER, SUPPORT_INBOX, notifyCustomer, notifySupport, ticketRef } from "@/lib/ticket-mail";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";

// Brevo inbound parsing posts every email received at *@reply.proveo.in here.
//  - t-<token>@reply.proveo.in : a reply on an existing ticket (from the customer, or from our team's mailbox)
//  - anything else (e.g. inbox@reply.proveo.in, where the support@proveo.in mailbox forwards a copy of every email)
//    opens a new ticket, unless the subject carries a ticket number we know, in which case it is added to that ticket.
// The URL must carry ?key=INBOUND_EMAIL_SECRET, because Brevo's inbound webhook has no signature of its own.

type Mailbox = { Name?: string | null; Address?: string | null } | string;
type Item = {
  MessageId?: string;
  From?: Mailbox;
  To?: Mailbox[];
  Cc?: Mailbox[];
  Recipients?: Mailbox[];
  Subject?: string;
  RawTextBody?: string | null;
  ExtractedMarkdownMessage?: string | null;
  Attachments?: { Name?: string }[];
  Headers?: Record<string, string | string[]>;
  SpamScore?: number;
  Spam?: { Score?: number };
};

const addr = (m?: Mailbox) => (typeof m === "string" ? m : m?.Address || "").trim().toLowerCase();
const name = (m?: Mailbox) => (typeof m === "string" ? "" : (m?.Name || "").trim());
const header = (h: Item["Headers"], key: string) => {
  if (!h) return "";
  const k = Object.keys(h).find((x) => x.toLowerCase() === key.toLowerCase());
  const v = k ? h[k] : "";
  return (Array.isArray(v) ? v.join(" ") : v || "").toString();
};

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export async function POST(request: Request) {
  if (!allow(`inbound:${clientIp(request)}`, 60, 60)) return tooMany();
  const secret = (process.env.INBOUND_EMAIL_SECRET || "").trim();
  const key = new URL(request.url).searchParams.get("key") || "";
  if (!secret || !safeEqual(key, secret)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => ({}))) as { items?: Item[] };
  const admin = createAdminClient();
  const results: string[] = [];
  for (const item of body.items || []) {
    try {
      results.push(await handle(admin, item));
    } catch (e) {
      console.error("Inbound email failed", (e as Error).message);
      results.push("error");
    }
  }
  // Always 200 so Brevo doesn't retry an email we deliberately skipped.
  return NextResponse.json({ ok: true, results });
}

async function handle(admin: ReturnType<typeof createAdminClient>, item: Item): Promise<string> {
  const from = addr(item.From);
  if (!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(from)) return "skipped:bad-sender";
  // Escape LIKE wildcards so an address can only ever match itself (case-insensitively).
  const fromLike = from.replace(/[\\%_]/g, (c) => `\\${c}`);
  if (header(item.Headers, NOTIFY_HEADER)) return "skipped:own-notice";
  // Our own mailbox answers in the admin console. Its emails must never be filed as the customer's words.
  if (from === SUPPORT_INBOX) return "skipped:own-mailbox";
  const auto = header(item.Headers, "Auto-Submitted").toLowerCase();
  const precedence = header(item.Headers, "Precedence").toLowerCase();
  if ((auto && auto !== "no") || ["bulk", "junk", "list", "auto_reply"].includes(precedence) || /^(mailer-daemon|postmaster|no-?reply)@/.test(from)) return "skipped:automatic";
  const spam = item.Spam?.Score ?? item.SpamScore ?? 0;
  if (spam >= 6) return "skipped:spam";

  const messageId = (item.MessageId || "").trim() || null;
  if (messageId) {
    const { data: dup } = await admin.from("ticket_messages").select("id").eq("message_id", messageId).maybeSingle();
    if (dup) return "skipped:duplicate";
  }

  const text = (item.ExtractedMarkdownMessage || item.RawTextBody || "").trim();
  const files = (item.Attachments || []).map((a) => a.Name).filter(Boolean) as string[];
  const message = `${text || "(no message text)"}${files.length ? `\n\n[Attachments received by email: ${files.join(", ")}. Open the support mailbox to see them.]` : ""}`.slice(0, 4000);
  const subject = (item.Subject || "").replace(/^\s*((re|fw|fwd)\s*:\s*)+/i, "").trim().slice(0, 140) || "Email to support";

  // Who is writing. A "From:" address can be forged, so an email is NEVER treated as coming from our team:
  // team replies are written in the admin console. (Team replies by email can return later, behind DKIM/DMARC
  // checks and a team-only reply address.) Every inbound email is filed as the customer's own message.
  const adminProfile = null as { id: string } | null;
  const fromTeam = false as boolean;

  // Which ticket: the private reply address, else a known ticket number in the subject.
  const all = [...(item.Recipients || []), ...(item.To || []), ...(item.Cc || [])].map(addr);
  const tokenAddr = all.find((a) => a.startsWith("t-") && a.endsWith(`@${INBOUND_DOMAIN}`));
  let ticket: { id: string; email_token: string; subject: string; email: string | null; contact_name: string | null; user_id: string | null } | null = null;
  if (tokenAddr) {
    const token = tokenAddr.slice(2, tokenAddr.indexOf("@"));
    if (/^[a-f0-9]{32}$/.test(token)) {
      ticket = (await admin.from("support_tickets").select("id, email_token, subject, email, contact_name, user_id").eq("email_token", token).maybeSingle()).data;
    }
  }
  if (!ticket) {
    const ref = /\[Proveo #([0-9A-F]{6})\]/i.exec(item.Subject || "")?.[1]?.toUpperCase();
    if (ref) {
      // Customers can only reach their own tickets this way; the team can reach any.
      let q = admin.from("support_tickets").select("id, email_token, subject, email, contact_name, user_id").order("updated_at", { ascending: false }).limit(fromTeam ? 500 : 50);
      if (!fromTeam) q = q.ilike("email", fromLike);
      const { data: cands } = await q;
      ticket = (cands || []).find((c) => ticketRef(c.id) === ref) || null;
    }
  }

  if (ticket) {
    await admin.from("ticket_messages").insert({ ticket_id: ticket.id, author_id: fromTeam ? adminProfile?.id || null : ticket.user_id, is_admin: fromTeam, body: message, source: "email", message_id: messageId, author_email: from });
    if (fromTeam) {
      await admin.from("support_tickets").update({ status: "in_progress", unread_by_user: true, unread_by_admin: false, updated_at: new Date().toISOString() }).eq("id", ticket.id);
      await notifyCustomer(ticket, text, { hasAccount: Boolean(ticket.user_id) });
      return "reply:team";
    }
    await admin.from("support_tickets").update({ status: "open", unread_by_admin: true, unread_by_user: false, updated_at: new Date().toISOString() }).eq("id", ticket.id);
    await notifySupport(ticket, text, "reply", "email");
    return "reply:customer";
  }

  // A brand-new email from a customer opens a ticket. Emails from our own team with no ticket are ignored.
  if (fromTeam) return "skipped:team-without-ticket";
  const { count: recent } = await admin.from("support_tickets").select("id", { count: "exact", head: true }).ilike("email", fromLike).gte("created_at", new Date(Date.now() - 86400000).toISOString());
  if ((recent || 0) >= 5) return "skipped:rate-limit";
  const { data: owner } = await admin.from("profiles").select("id, full_name").ilike("email", fromLike).maybeSingle();
  const { data: created } = await admin
    .from("support_tickets")
    .insert({ user_id: owner?.id || null, email: from, contact_name: name(item.From) || owner?.full_name || null, subject, category: "other", source: "email" })
    .select("id, email_token, subject, email, contact_name, user_id")
    .single();
  if (!created) return "error:create";
  await admin.from("ticket_messages").insert({ ticket_id: created.id, author_id: owner?.id || null, is_admin: false, body: message, source: "email", message_id: messageId, author_email: from });
  await notifyCustomer(created, text, { hasAccount: Boolean(owner), acknowledgement: true });
  return "created";
}
