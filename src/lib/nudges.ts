import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailConfigured, sendEmail } from "@/lib/email";
import { isOn } from "@/lib/switches";

const DAY = 86400000;
/** Timing: first reminder once the interview is a day old, second once it is three days old. */
export const NUDGE1_AFTER_DAYS = 1;
export const NUDGE2_AFTER_DAYS = 3;
/** Older interviews are never nudged, so switching this on can't email a backlog of old interviews. */
const NUDGE1_MAX_AGE_DAYS = 4;
const NUDGE2_MAX_AGE_DAYS = 6;
const BATCH = 60;

function secret() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}
export function unsubToken(userId: string) {
  return createHmac("sha256", secret()).update(`unsub:${userId}`).digest("hex").slice(0, 32);
}
export function validUnsubToken(userId: string, token: string) {
  const a = Buffer.from(unsubToken(userId));
  const b = Buffer.from(token || "");
  return a.length === b.length && timingSafeEqual(a, b);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function compose(kind: 1 | 2, o: { name: string | null; role: string | null; link: string; unsub: string }) {
  const hi = o.name ? `Hi ${o.name.split(" ")[0]},` : "Hi,";
  const forRole = o.role ? ` for ${o.role}` : "";
  const subject = kind === 1 ? "Your interview feedback is ready" : "Your interview feedback is still waiting";
  const lines =
    kind === 1
      ? [`You finished your practice interview${forRole} on Interviewly. Your full feedback report is ready: what you did well, what to improve, and a review of each answer.`, "Open it whenever you like:"]
      : [`A quick reminder that your feedback report${forRole} is still waiting for you. It takes a few minutes to read and shows exactly what to work on before your next real interview.`, "You can open it here:"];
  const text = `${hi}\n\n${lines.join("\n\n")}\n${o.link}\n\nGood luck with your preparation,\nTeam Interviewly\n\nYou get this because you took an interview on Interviewly. Unsubscribe from reminder emails: ${o.unsub}`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:auto;color:#1b1b1b;line-height:1.55">
<p>${esc(hi)}</p><p>${esc(lines[0])}</p><p>${esc(lines[1])}</p>
<p><a href="${o.link}" style="display:inline-block;background:#c6613f;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">View my feedback</a></p>
<p>Good luck with your preparation,<br>Team Interviewly</p>
<p style="font-size:12px;color:#777">You get this because you took an interview on Interviewly. <a href="${o.unsub}" style="color:#777">Unsubscribe from reminder emails</a>.</p></div>`;
  return { subject, text, html };
}

/**
 * Soft nudges to candidates who finished their own interview but haven't unlocked the report: one about a day after,
 * one about three days after. They stop when the report is unlocked or the person unsubscribes. No scores, and
 * nothing about the answers, ever goes in the email. Employer-sponsored interviews are never nudged.
 * Marks each interview before sending, so a retry can't send twice. Does nothing until Brevo is configured.
 */
export async function runNudges(origin: string) {
  if (!emailConfigured()) return { skipped: "not_configured" as const };
  if (!(await isOn("candidate_nudges"))) return { skipped: "switched_off" as const };
  const admin = createAdminClient();
  const now = Date.now();
  let sent = 0;
  let failed = 0;

  for (const kind of [1, 2] as const) {
    const after = kind === 1 ? NUDGE1_AFTER_DAYS : NUDGE2_AFTER_DAYS;
    const maxAge = kind === 1 ? NUDGE1_MAX_AGE_DAYS : NUDGE2_MAX_AGE_DAYS;
    let q = admin
      .from("interviews")
      .select("id, user_id, target_role, completed_at, nudge1_at")
      .eq("status", "completed")
      .eq("paid", false)
      .gt("price_inr", 0)
      .is("org_id", null)
      .lt("completed_at", new Date(now - after * DAY).toISOString())
      .gt("completed_at", new Date(now - maxAge * DAY).toISOString())
      .limit(BATCH);
    q = kind === 1 ? q.is("nudge1_at", null) : q.not("nudge1_at", "is", null).is("nudge2_at", null).lt("nudge1_at", new Date(now - DAY).toISOString());
    const { data: due } = await q;

    for (const iv of due || []) {
      const { data: claimed } = await admin
        .from("interviews")
        .update({ [kind === 1 ? "nudge1_at" : "nudge2_at"]: new Date().toISOString() })
        .eq("id", iv.id)
        .is(kind === 1 ? "nudge1_at" : "nudge2_at", null)
        .select("id");
      if (!claimed?.length) continue;
      const { data: p } = await admin.from("profiles").select("email, full_name, blocked, email_optout").eq("id", iv.user_id).maybeSingle();
      if (!p?.email || p.blocked || p.email_optout) continue;
      const unsub = `${origin}/unsubscribe?u=${iv.user_id}&t=${unsubToken(iv.user_id)}`;
      const mail = compose(kind, { name: p.full_name, role: iv.target_role, link: `${origin}/results/${iv.id}`, unsub });
      const res = await sendEmail({ to: p.email, ...mail, unsubscribeUrl: unsub });
      if (res === "sent") sent += 1;
      else failed += 1;
    }
  }
  return { sent, failed };
}
