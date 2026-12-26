import type { Metadata } from "next";
import { BRAND, GRACE_DAYS, ROOT, SUPPORT, TEST, TRIAL_DAYS } from "@/lib/config";
import { Foot, Head } from "../chrome";
export const metadata: Metadata = { title: "Terms" };
export default function Terms() {
  return (<><Head /><main className="narrow prose"><h1>Terms</h1>{TEST && <p className="tell">Draft wording. A lawyer should read it before clinics can apply.</p>}
    <p>These terms are between your clinic and Proveo, which runs {BRAND}.</p>
    <h2>Who can apply</h2><p>You may apply for a clinic or hospital in India that you own or run, or when its owner has asked you to. We check each application, by phone and in the medical council’s public register. We may decline an application, and we tell you why.</p>
    <h2>What you give us</h2><p>The facts on your site are yours: names, degrees, registration numbers, rates and timings. You confirm that they are true, and you keep them up to date. What you tick from Google Maps becomes something you say yourself, so check each line. Only name a website that is your own. Only send photos that you may use, and never one that shows a patient or a patient’s papers.</p>
    <h2>What AI does</h2><p>AI prepares the wording in English, Marathi and Hindi from what you send. It can make mistakes. Read the site in the languages you know before you send it for approval. The site says that its words were prepared with AI.</p>
    <h2>Medical advertising</h2><p>Your site may inform patients. It may not carry patient reviews, claims to be the best, promises of a result, or offers. We check for this, but you remain responsible for following the rules that apply to you. We don’t give legal advice, and a site from us doesn’t prove that you meet any law.</p>
    <h2>Requests on WhatsApp</h2><p>You choose one WhatsApp number for requests, and someone on that phone agrees to it. Use it only to answer about visits. Don’t send advice, reports or anything about a patient’s health through Proveo’s number. We may stop WhatsApp for a clinic if patients complain or if Meta asks us to, and requests then come by email.</p>
    <h2>Your address</h2><p>You use an address that ends in {ROOT} while your plan is on. The address belongs to Proveo. If your site is deleted, or stays paused for 12 months, we may free the address after writing to you.</p>
    <h2>Free days and Autopay</h2><p>Your site is free for {TRIAL_DAYS} days from the day it opens. After that it costs the monthly price you saw when you turned on Autopay. Razorpay takes the payment through UPI Autopay or your card, and your bank tells you a day before. If the price changes, you decide again before a new price is charged.</p>
    <p>If a payment fails, your site stays open for {GRACE_DAYS} days while the bank tries again. When the plan ends, the site pauses. Patients then see only the clinic’s name, address and phone number. Nothing is deleted.</p>
    <h2>Stopping</h2><p>You can stop Autopay any time from your page or your UPI app. The site stays open until the end of the days you paid for. We don’t refund part of a month, unless a payment was taken by mistake or the site was down for more than 3 days because of us.</p>
    <h2>When we may switch a site off</h2><p>We may switch a site off if it is false, unsafe for patients, breaks the medical advertising rules, or if a medical council or a court asks us to. We tell you why.</p>
    <h2>Questions</h2><p>Write to <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>.</p></main><Foot /></>);
}
