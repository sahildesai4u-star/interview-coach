import "server-only";
import { PRACTICE } from "@/lib/practice/flag";
import { noteEmail } from "@/lib/watch";

export type EmailResult = "sent" | "not_configured" | "failed";

/** True when transactional email through Brevo is set up (BREVO_API_KEY and BREVO_SENDER_EMAIL). */
export const emailConfigured = () => Boolean((process.env.BREVO_API_KEY || "").trim() && (process.env.BREVO_SENDER_EMAIL || "").trim());

/**
 * Sends one transactional email through Brevo's API. Used for reminder emails (login and invite emails go through
 * Supabase's own mailer). Returns "not_configured" without calling anything when the keys are missing.
 */
export async function sendEmail(input: { to: string; subject: string; html: string; text: string; unsubscribeUrl?: string; replyTo?: string; headers?: Record<string, string>; side?: "interviews" | "websites"; kind?: string; ref?: string }): Promise<EmailResult> {
  const status = await deliver(input);
  if (status !== "not_configured") noteEmail({ side: input.side, kind: input.kind || "other", to: input.to, subject: input.subject, status, ref: input.ref });
  return status;
}

async function deliver(input: { to: string; subject: string; html: string; text: string; unsubscribeUrl?: string; replyTo?: string; headers?: Record<string, string> }): Promise<EmailResult> {
  if (PRACTICE) return "sent"; // nobody is written to from a practice copy; the email is only listed under Emails sent
  if (!emailConfigured()) return "not_configured";
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", "api-key": process.env.BREVO_API_KEY!.trim() },
      body: JSON.stringify({
        sender: { email: process.env.BREVO_SENDER_EMAIL!.trim(), name: (process.env.BREVO_SENDER_NAME || "Proveo").trim() },
        to: [{ email: input.to }],
        subject: input.subject,
        htmlContent: input.html,
        textContent: input.text,
        ...(input.replyTo ? { replyTo: { email: input.replyTo } } : {}),
        ...(input.unsubscribeUrl || input.headers
          ? { headers: { ...(input.headers || {}), ...(input.unsubscribeUrl ? { "List-Unsubscribe": `<${input.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : {}) } }
          : {}),
      }),
    });
    if (!res.ok) {
      console.error("Brevo send failed", res.status, (await res.text()).slice(0, 200));
      return "failed";
    }
    return "sent";
  } catch (e) {
    console.error("Brevo send error", (e as Error).message);
    return "failed";
  }
}
