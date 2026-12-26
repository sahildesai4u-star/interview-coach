import { seo } from "@/lib/seo";
import { ContactLink } from "@/components/contact-link";
import { APP_NAME, BUSINESS_ADDRESS } from "@/lib/config";
import { serverTranscribeEnabled } from "@/lib/transcribe";

export const metadata = seo({ title: "Privacy policy · Proveo", description: "What Proveo collects, why, how long it is kept, and how to have it deleted. Audio and video interviews are analysed on your own device.", path: "/privacy" });

export const dynamic = "force-dynamic";

export default function Privacy() {
  const fallback = serverTranscribeEnabled();
  const adTags = Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID || process.env.NEXT_PUBLIC_GTAG_ID);
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="text-muted">Last updated: 25 December 2026</p>
      <p>
        This policy explains how {APP_NAME} (a sole proprietorship based in {BUSINESS_ADDRESS}) collects and uses your personal data, in line with India's Digital Personal Data Protection Act, 2023. By using the Service you consent to this processing for the purposes below.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Account details:</b> your email address and, if you sign in with Google or LinkedIn, your name.</li>
        <li><b>Profile and CV:</b> the CV you upload, the text we read from it, and the role, experience and industry you enter.</li>
        <li><b>Interview answers:</b> your typed answers, or the text of your spoken answers produced by your browser's speech recognition.</li>
        <li><b>Delivery measurements:</b> for audio and video interviews, numbers such as speaking pace, pauses, filler words, eye-contact percentage and posture percentage.</li>
        <li><b>Test answers:</b> for the spoken English and aptitude tests, the text of your spoken answers (made by your browser's speech recognition), your multiple-choice answers and your scores. If an employer sent you the test, they receive your answers and scores.</li>
        <li><b>Visit statistics:</b> which page was viewed, the site or campaign that sent you there, whether you are on a phone or a computer, and your country. We don&apos;t use cookies for this or store your IP address. Your browser keeps a small note of where you first came from, so that if you sign up we can see which channel brought you.</li>
        <li><b>Free try without an account:</b> when you try two questions before signing up, your answers are sent to our AI provider to be scored and are not saved. We keep only the role, the score, the channel that brought you and a one-way scrambled form of your IP address (used to limit free tries).</li>
        <li><b>The Gussa Test (the practice call with an angry customer):</b> your browser turns what you say into words. Those words are sent to our AI provider to answer you and mark the call, and are not saved. We keep only which customer you spoke to, the language, your score, the channel that brought you and the same scrambled form of your IP address. A challenge link holds the customer, the language, the score and the customer&apos;s temper, and nothing you said.</li>
        {adTags && <li><b>Advertising measurement:</b> our pages use the Meta Pixel{process.env.NEXT_PUBLIC_GTAG_ID ? " and Google tag" : ""}, which set cookies so Meta{process.env.NEXT_PUBLIC_GTAG_ID ? " and Google" : ""} can tell us whether a visit, sign-up or purchase came from one of our ads. They are not used on interview, test or employer pages, and we never share your CV, answers or scores with them.</li>}
        <li><b>Payment records:</b> order and payment IDs and amounts from Razorpay. We never receive your card, UPI PIN or bank details.</li>
      </ul>

      <h2>What we do NOT collect</h2>
      <p>
        <b>Your audio and video are never stored by us{fallback ? "" : " and are never uploaded"}.</b> They are analysed on your own device while you answer; only the resulting text and numbers are saved. Note that your browser's speech recognition may be provided by your browser maker (for example Google in Chrome or Apple in Safari) under their own privacy terms.
      </p>
      {fallback && (
        <p>
          <b>One exception, only when live captions fail:</b> if your browser cannot turn an answer into text, the audio of that one answer is sent securely to a speech-to-text provider, converted to text, and discarded. It is not kept by us, and your video is never uploaded.
        </p>
      )}

      <h2>How we use it</h2>
      <ul>
        <li>To generate interview questions from your CV and target role, and to score your answers and write your report.</li>
        <li>To prevent account sharing (matching the name on new CVs to your account).</li>
        <li>To process payments and give you what you paid for.</li>
        <li>To keep the Service secure and fix problems.</li>
      </ul>
      <p>We do not sell your data and do not use it for advertising profiles.</p>

      <h2>Who processes it for us</h2>
      <ul>
        <li><b>Anthropic</b> (Claude AI): reads your CV and answers to create questions and feedback. Anthropic does not use API data to train its models by default.</li>
        <li><b>Supabase</b>: secure database, sign-in and file storage.</li>
        <li><b>Vercel</b>: website hosting.</li>
        <li><b>Razorpay</b>: payments.</li>
        {adTags && <li><b>{process.env.NEXT_PUBLIC_META_PIXEL_ID ? "Meta" : ""}{process.env.NEXT_PUBLIC_META_PIXEL_ID && process.env.NEXT_PUBLIC_GTAG_ID ? " and " : ""}{process.env.NEXT_PUBLIC_GTAG_ID ? "Google" : ""}</b>: advertising measurement, as described above.</li>}
        <li><b>Brevo</b>: sends our emails (sign-in links, receipts, reminders, test and interview invitations, support replies).</li>
        <li><b>A speech-to-text provider</b>: only if your browser could not turn a spoken answer into text, that one answer&apos;s audio is sent to be transcribed and is not stored by us.</li>
      </ul>
      <p>Some of these providers may process data outside India, with appropriate safeguards.</p>

      <h2>How long we keep it</h2>
      <p>We keep your data while your account is active. You can delete your account yourself at any time from your profile page (&quot;Delete my account&quot;): your CV files, interviews, reports, test results, CV Studio work and our copy of your payment history are removed straight away. If you ask us instead, we do it within 30 days.</p>
      <p><b>Payment records:</b> our payment partner, Razorpay, keeps its own record of each payment (amount, date, order and payment IDs, and the payment method details it collected) for as long as Indian tax and payment rules require, even after you delete your Proveo account. Those records are held by Razorpay under its own privacy policy; we can&apos;t delete them, but you can contact Razorpay about them.</p>
      <p>If an employer uploaded your CV to screen it for a job, it is kept only while that job posting is open (at most 45 days) and is deleted automatically when the posting ends; the employer keeps your score and any interview report. You can ask us to remove your CV sooner through <ContactLink /> and we will tell the employer.</p>

      <h2>Your rights</h2>
      <p>You can ask to access, correct or delete your data, or withdraw consent, through <ContactLink />. You can update your CV and details at any time from your dashboard.</p>

      <h2>Contact / Grievance officer</h2>
      <p>Contact our grievance officer through <ContactLink />. We aim to respond within 7 days.</p>
    </>
  );
}
