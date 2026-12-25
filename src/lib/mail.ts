import "server-only";
import { TEST } from "./config";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Plain email with an optional button. Test copies never send: the caller keeps the text in the clinic's test outbox instead. */
export async function sendMail(to: string, subject: string, text: string, button?: { label: string; url: string }): Promise<boolean> {
  if (TEST) return true;
  const key = (process.env.BREVO_API_KEY || "").trim(), from = (process.env.BREVO_SENDER_EMAIL || "").trim();
  if (!key || !from) { console.error("Email is not set up"); return false; }
  const paras = text.split("\n\n").map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#0b1c4a;line-height:1.55">${paras}${button ? `<p><a href="${esc(button.url)}" style="display:inline-block;background:#0b3ba7;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:6px">${esc(button.label)}</a></p>` : ""}</div>`;
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST", headers: { "content-type": "application/json", accept: "application/json", "api-key": key }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ sender: { email: from, name: "Proveo Clinics" }, to: [{ email: to }], subject: subject.slice(0, 150), htmlContent: html, textContent: text + (button ? `\n\n${button.label}: ${button.url}` : "") }),
    });
    if (!r.ok) console.error("Email not sent", r.status);
    return r.ok;
  } catch (e) { console.error("Email not sent", (e as Error).message); return false; }
}
