import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import RunCheck from "./run-check";
import EmailSetup from "./email-setup";
import { emailConfigured } from "@/lib/email";
import { INBOUND_DOMAIN, SUPPORT_INBOX } from "@/lib/ticket-mail";

export default async function HealthPage() {
  if (!(await requireAdmin())) notFound();
  return (
    <div className="space-y-6">
    <section className="card space-y-3">
      <h2 className="font-serif text-xl font-bold">Support email</h2>
      <p className="text-sm text-muted">
        Tickets email {SUPPORT_INBOX}; replies to those emails go back onto the ticket. Emails sent to {SUPPORT_INBOX} become tickets once the mailbox forwards a copy to inbox@{INBOUND_DOMAIN}. Sending: {emailConfigured() ? "connected" : "not connected (add the Brevo key in Vercel)"}. Inbound: {process.env.INBOUND_EMAIL_SECRET ? "secret set" : "INBOUND_EMAIL_SECRET missing"}.
      </p>
      <EmailSetup />
    </section>
    <section className="card space-y-3">
      <h2 className="font-serif text-xl font-bold">AI health check</h2>
      <p className="text-sm text-muted">
        Runs the main AI steps once on made-up sample data. For candidates: practice questions, the interview report, the CV rewrite and the English score. For employers: drafting an 18-question bank, screening a CV (including one that tries to trick the AI), CV follow-up questions, drawing a candidate&apos;s questions and scoring an interview. Costs about ₹10 per run.
      </p>
      <RunCheck />
    </section>
    </div>
  );
}
