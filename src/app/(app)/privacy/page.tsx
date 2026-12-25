import type { Metadata } from "next";
import { BRAND, SUPPORT, TEST } from "@/lib/config";
import { Foot, Head } from "../chrome";
export const metadata: Metadata = { title: "Privacy" };
export default function Privacy() {
  return (<><Head /><main className="narrow prose"><h1>Privacy</h1>{TEST && <p className="tell">Draft wording. A lawyer should read it before clinics can apply.</p>}
    <h2>For clinics</h2><p>We keep your email, the clinic&apos;s details, the site you build and a record of your payments. We use them to run your site and to write to you about it. We don&apos;t sell them, and we don&apos;t send newsletters.</p>
    <p>Photos of your rate board and what you write to the AI are sent to Anthropic, the company whose AI prepares the wording. We don&apos;t keep those photos after the site is built. The photo you put on your site is kept until you replace it or delete the site.</p>
    <p>Payments are handled by Razorpay. We never see your card number or UPI PIN.</p>
    <h2>For patients</h2><p>When you ask a clinic for a time, that clinic receives your name, mobile number and the day and time you picked. It uses them only to call you back. We keep them for the clinic for 90 days and then delete them. We don&apos;t ask about your health, so please don&apos;t write about it. To see, correct or delete your request, ask the clinic or write to us.</p>
    <h2>Cookies</h2><p>One cookie keeps a clinic signed in to {BRAND}. Clinics&apos; own sites set no cookies. There are no ads and no tracking.</p>
    <h2>Who else handles the data</h2><p>Vercel hosts the sites and stores the data in Mumbai. Brevo delivers our emails. Razorpay takes payments. Anthropic runs the AI.</p>
    <h2>Deleting</h2><p>A clinic can delete its site and everything in it from its Plan page. Razorpay keeps its own payment records for as long as the law asks.</p>
    <h2>Questions or complaints</h2><p>Write to <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>. We answer within 7 days.</p></main><Foot /></>);
}
