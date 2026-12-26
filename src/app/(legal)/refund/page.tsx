import { seo } from "@/lib/seo";
import { ContactLink } from "@/components/contact-link";
import { APP_NAME } from "@/lib/config";

export const metadata = seo({ title: "Refund and cancellation policy · Proveo", description: "When Proveo refunds a report, test, pass or plan, how to ask, and how long the money takes to reach you.", path: "/refund" });

export default function Refund() {
  return (
    <>
      <h1>Refund &amp; Cancellation Policy</h1>
      <p className="text-muted">Last updated: 25 December 2026</p>

      <h2>Pay after you practise</h2>
      <p>
        With {APP_NAME} you take the audio or video interview first and see your overall score for free. You only pay if you choose to unlock the full report. Because you can see the result before paying, unlocked reports are generally non-refundable.
      </p>

      <h2>When we refund</h2>
      <ul>
        <li>You were charged but the report did not unlock: we unlock it or refund you in full.</li>
        <li>You were charged twice for the same report or pack: we refund the duplicate.</li>
        <li>A technical fault on our side made the report clearly unusable (for example, it failed to analyse your answers): we refund or give you a free replacement interview, your choice.</li>
        <li>You paid for a spoken English test attempt but it did not start or could not be scored: we give you the attempt back or refund it.</li>
        <li>Unused pack credits can be refunded within 7 days of purchase if none of the pack has been used.</li>
      </ul>

      <h2>Downloads</h2>
      <p>
        You get the Team Leader Interview Kit files as soon as you pay, and you can see sample pages before you buy, so we don&apos;t refund a change of mind. If a file doesn&apos;t open, or you were charged twice, we refund you.
      </p>

      <h2>How to request</h2>
      <p>
        Contact us through <ContactLink /> within 7 days of the payment with your registered email and the Razorpay payment ID (in your payment confirmation). We reply within 3 working days. Approved refunds go back to the original payment method within 5–7 working days.
      </p>

      <h2>Cancellation</h2>
      <p>There are no subscriptions or automatic renewals. You can stop using the Service at any time.</p>
    </>
  );
}
