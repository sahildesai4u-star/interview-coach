import "server-only";
import { after } from "next/server";
import { sendEmail } from "@/lib/email";
import { allow } from "@/lib/rate-limit";
import { NOTIFY_HEADER, SUPPORT_INBOX } from "@/lib/ticket-mail";
import { noteError } from "@/lib/watch";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Emails the team when something fails for a real visitor, so it isn't only written to the logs.
 * At most one email per problem every 30 minutes from each server instance. Never throws and never holds up the visitor.
 * Keep `detail` free of personal data: it is sent by email.
 */
export function alertTeam(problem: string, detail: string) {
  if (process.env.VERCEL_ENV === "preview") return; // test builds are not real visitors
  noteError(`alert:${problem}`, problem, detail);
  if (!allow(`alert:${problem}`, 1, 1800)) return;
  const when = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const health = `${(process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "")}/admin/health`;
  const text = `${problem}\n\nThis happened on ${when} (India time) and may be affecting everyone who uses it.\n\n${detail}\n\nRun the AI health check: ${health}\n\nRepeats of the same problem are held back for 30 minutes.`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#0f1330;line-height:1.55">
<p><b>${esc(problem)}</b></p>
<p>This happened on ${esc(when)} (India time) and may be affecting everyone who uses it.</p>
<div style="border-left:3px solid #dc2626;background:#fef2f2;padding:12px 16px;margin:16px 0;white-space:pre-wrap">${esc(detail)}</div>
<p><a href="${health}">Run the AI health check</a></p>
<p style="font-size:12px;color:#566083">Repeats of the same problem are held back for 30 minutes.</p></div>`;
  const send = async () => {
    // The header stops a forwarded copy from being turned into a support ticket.
    const sent = await sendEmail({ to: SUPPORT_INBOX, subject: `Proveo alert: ${problem}`.slice(0, 150), text, html, kind: "team", headers: { [NOTIFY_HEADER]: "1" } });
    if (sent !== "sent") console.error("Alert email not sent", sent, problem);
  };
  try {
    after(send); // runs once the visitor has their reply
  } catch {
    void send(); // not inside a request
  }
}

/** Sends a plain email to the team mailbox. Returns whether it went out. Never throws. */
export async function mailTeam(subject: string, lines: string[]) {
  const when = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const all = [...lines, `Sent ${when} (India time).`];
  const sent = await sendEmail({
    to: SUPPORT_INBOX,
    subject: subject.replace(/[\r\n]+/g, " ").slice(0, 150),
    text: all.join("\n\n"),
    html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#0f1330;line-height:1.55">${all.map((l) => `<p>${esc(l)}</p>`).join("")}</div>`,
    kind: "team",
    headers: { [NOTIFY_HEADER]: "1" },
  }).catch(() => "failed" as const);
  if (sent !== "sent") console.error("Team email not sent", sent);
  return sent === "sent";
}

/**
 * Emails the team that something went wrong in one visitor's interview, with their address so they can be helped.
 * `key` holds back repeats of the same thing for an hour. Never put CV text or interview answers in `lines`.
 */
export function notifyTeam(key: string, subject: string, lines: string[]) {
  if (process.env.VERCEL_ENV === "preview") return;
  if (!allow(`notify:${key}`, 1, 3600)) return;
  try {
    after(() => mailTeam(subject, lines));
  } catch {
    void mailTeam(subject, lines);
  }
}
