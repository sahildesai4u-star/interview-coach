import type { Metadata } from "next";
import { BRAND, SUPPORT, TEST } from "@/lib/config";
import { Foot, Head } from "../chrome";
export const metadata: Metadata = { title: "Privacy" };
export default function Privacy() {
  return (<><Head /><main className="narrow prose"><h1>Privacy</h1>{TEST && <p className="tell">Draft wording. A lawyer should read it before clinics can apply.</p>}
    <h2>For clinics</h2><p>We keep your email, the clinic’s details, the site you build and a record of your payments. We use them to run your site and to write to you about it. We don’t sell them, and we don’t send newsletters.</p>
    <p>You sign in with Google or with a code sent to your email. If you use Google, it tells us only your email address. If you add an authenticator, we keep its key locked with a second key that is stored elsewhere.</p>
    <p>If you paste a Google Maps link, we ask Google about that one place and show you the answer. We keep the place’s number at Google and what you tick as your own details, and nothing else. If you give us your present website, we read up to four of its pages once and don’t keep them.</p>
    <p>Photos of your rate board, the text of your present website and what you write to the AI are sent to Anthropic, the company whose AI prepares the wording. We don’t keep those photos after the site is built. Photos you put on your site are kept until you remove them or delete the site.</p>
    <p>Payments are handled by Razorpay. We never see your card number or UPI PIN.</p>
    <h2>For patients</h2><p>When you ask a clinic for a time, that clinic receives your name, mobile number and the day and time you picked. It uses them only to answer you. We keep them, with the clinic’s answer, for 90 days and then delete them. We don’t ask about your health, so please don’t write about it. To see, correct or delete your request, ask the clinic or write to us.</p>
    <h2>Answers on WhatsApp</h2><p>You choose on the clinic’s site whether you want the answer on WhatsApp or by a phone call. If you choose WhatsApp, a message about that visit comes from Proveo’s number and goes through WhatsApp, which belongs to Meta. It holds the clinic’s name, the day, the time and its phone number, and nothing about your health. Reply STOP and we don’t write to you again.</p><p>Don’t write about an illness there. Nobody reads what you type, we don’t pass it on, and we don’t keep it. We keep only when you last wrote and which request it was about, for 90 days.</p><p>If a clinic uses WhatsApp, your name, number and time also reach the clinic’s phone there. The clinic decides how long its chats stay on that phone.</p>
    <h2>Cookies</h2><p>One cookie keeps a clinic signed in to {BRAND}. Clinics’ own sites set no cookies. There are no ads and no tracking.</p>
    <h2>Who else handles the data</h2><p>Vercel hosts the sites and stores the data in Mumbai. Brevo delivers our emails. Razorpay takes payments. Anthropic runs the AI. Meta carries WhatsApp messages. Google confirms your email if you sign in with it, and answers when you look up a Maps link.</p>
    <h2>Deleting</h2><p>A clinic can delete its site and everything in it from its Plan page. Razorpay keeps its own payment records for as long as the law asks.</p>
    <h2>Questions or complaints</h2><p>Write to <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>. We answer within 7 days.</p></main><Foot /></>);
}
