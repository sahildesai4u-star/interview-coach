import "server-only";
import { APP_HOST, BRAND, SUPPORT, TEST } from "./config";
import { render } from "./letters";
import { update } from "./store";
import type { Letter } from "./types";

// Every email goes out from support@proveo.in, and a reply comes back to it. A copy of what a clinic receives goes there too,
// so that one mailbox holds the whole story of each site.
//
// A test copy never writes to a clinic. If it has its own Brevo key (CLINICS_BREVO_KEY), each email goes to support@proveo.in
// instead, marked as a test and saying who it was for. Without a key it is only kept for the page that shows test emails.
const KEY = () => (process.env.CLINICS_BREVO_KEY || (TEST ? "" : process.env.BREVO_API_KEY) || "").trim();
export const canSend = () => Boolean(KEY());
/** Test emails a day, so that nobody's inbox fills up while someone plays with a test copy. */
const TEST_CAP = 40;

async function brevo(m: { to: string; subject: string; html: string; text: string; replyTo: string; replyName?: string; bcc?: string; thread?: string }) {
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST", headers: { "content-type": "application/json", accept: "application/json", "api-key": KEY() }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        sender: { email: SUPPORT, name: BRAND }, to: [{ email: m.to }], ...(m.bcc && m.bcc !== m.to ? { bcc: [{ email: m.bcc }] } : {}), replyTo: { email: m.replyTo, ...(m.replyName ? { name: m.replyName } : {}) },
        subject: m.subject, htmlContent: m.html, textContent: m.text, ...(m.thread ? { headers: { References: m.thread, "X-Entity-Ref-ID": m.thread } } : {}), tags: ["clinics"],
      }),
    });
    if (!r.ok) console.error("Email not sent", r.status, (await r.text().catch(() => "")).slice(0, 160));
    return r.ok;
  } catch (e) { console.error("Email not sent", (e as Error).message); return false; }
}

const hide = (email: string) => email.replace(/^(.{2}).*(@.*)$/, "$1***$2");
export async function post(l: Letter, clinicEmail: string): Promise<"sent" | "failed" | "test"> {
  const base = `https://${TEST ? process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL || process.env.DEPLOY_PRIME_URL?.replace("https://", "") || "localhost:4010" : APP_HOST}`;
  const m = render(l, { base, support: SUPPORT, ...(TEST ? { test: `Test email. On the real site this goes to ${l.to === "proveo" ? SUPPORT : hide(clinicEmail)}.` } : {}) });
  if (!KEY()) { if (!TEST) console.error("Email is not set up"); return TEST ? "test" : "failed"; }
  const thread = `<${l.ref.toLowerCase()}@sites.proveo.in>`;
  if (TEST) {
    let full = false;
    const day = new Date().toISOString().slice(0, 10);
    await update<{ n: number }>(`mailcap/${day}`, (x) => { full = x.n >= TEST_CAP; return full ? null : { n: x.n + 1 }; }, () => ({ n: 0 }));
    if (full) return "test";
    return (await brevo({ to: SUPPORT, subject: `[Test] ${m.subject}`, html: m.html, text: m.text, replyTo: SUPPORT, thread })) ? "sent" : "failed";
  }
  const ok = l.to === "proveo"
    ? await brevo({ to: SUPPORT, ...m, replyTo: clinicEmail || SUPPORT, replyName: l.clinic, thread })
    : !clinicEmail ? false : await brevo({ to: clinicEmail, bcc: SUPPORT, ...m, replyTo: SUPPORT, replyName: BRAND, thread });
  return ok ? "sent" : "failed";
}

/** Sign-in codes go only to the person signing in, never as a copy to anyone else. A test copy shows the code on the page. */
export async function postCode(to: string, code: string): Promise<boolean> {
  if (TEST) return true;
  if (!KEY()) { console.error("Email is not set up"); return false; }
  const text = `Your code is ${code}. It works for 10 minutes.\n\nIf you didn't ask for it, you can ignore this email. Nobody from Proveo will ever ask you for this code.`;
  const html = `<div style="font-family:Hind,Arial,Helvetica,sans-serif;max-width:480px;margin:auto;padding:24px;color:#0c1b3d"><p style="font-size:17px">Your code for ${BRAND}</p><p style="font:700 40px/1 Arial;letter-spacing:8px;background:#ffc91f;border:3px solid #0b3ba7;color:#0b3ba7;border-radius:6px;padding:18px 24px;text-align:center">${code}</p><p style="font-size:16px;line-height:1.5">It works for 10 minutes. If you didn't ask for it, you can ignore this email. Nobody from Proveo will ever ask you for this code.</p></div>`;
  return brevo({ to, subject: `${code} is your ${BRAND} code`, html, text, replyTo: SUPPORT });
}
