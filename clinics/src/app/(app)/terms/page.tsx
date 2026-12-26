import type { Metadata } from "next";
import { APPROVAL_DAYS } from "@/lib/workdays";
import { BRAND, GRACE_DAYS, INTERVIEW, ROOT, SUPPORT, TEST, TRIAL_DAYS } from "@/lib/config";
import { LEFT_OUT } from "@/lib/trades";
import { Foot, Head } from "../chrome";
export const metadata: Metadata = { title: "Terms", alternates: { canonical: "/terms" } };
export default function Terms() {
  return (<><Head /><main className="narrow prose"><h1>Terms</h1>{TEST && <p className="tell">Draft wording. A lawyer should read it before anyone can build.</p>}
    <p>These terms are between your business and Proveo, which runs {BRAND}. Interview practice has <a href={`${INTERVIEW}/terms`}>its own terms</a>.</p>
    <h2>Who can build a site</h2><p>You may build one for a business in India that you own or run, or when its owner has asked you to. We check each one before it opens. We call the phone number, and for a clinic we look in the medical council’s public register. For a food business we look up the FSSAI number. We aim to answer within {APPROVAL_DAYS} working days, Monday to Friday, public holidays left out. We may decline, and we tell you why.</p>
    <h2>Businesses we don’t open sites for yet</h2><p>Some work has its own advertising rules or licences, which we can’t check yet: {LEFT_OUT.map((x) => x.what).join(", ")}.</p>
    <h2>What you give us</h2><p>The facts on your site are yours: names, degrees, prices, timings and everything you sell or offer. You confirm that they are true, and you keep them up to date. What you tick from Google Maps becomes something you say yourself, so check each line. Only name a website that is your own. Only send photos that you may use. Ask first before you show someone’s face, and ask the parents before you show a child. Never send one that shows a patient or a patient’s papers.</p>
    <h2>What AI does</h2><p>AI prepares the wording in English, Marathi and Hindi from what you send. It can make mistakes. Read the site in the languages you know before you send it to us. The site says that its words were prepared with AI.</p>
    <h2>Offers and customers’ words</h2><p>An offer must be real, and it needs a last day. Customers’ words must come from a real customer who agreed that you may show them. You may not write them yourself, pay for them, or copy them from Google. You may not promise a result, such as marks, a job, weight lost or an illness cured.</p>
    <h2>Clinics and hospitals</h2><p>A clinic’s site may inform patients. It may not carry patient reviews, claims to be the best, promises of a result, or offers.</p>
    <h2>Following the law</h2><p>We check for these things, but you remain responsible for the rules and licences that apply to your business. We don’t give legal advice, and a site from us doesn’t prove that you meet any law.</p>
    <h2>Orders, bookings and payments from your customers</h2><p>Your site passes on requests and helps people write an order to you on WhatsApp. What you sell, deliver and charge is between you and them. Proveo takes no payment from your customers and no share of your sales.</p>
    <h2>Requests on WhatsApp</h2><p>You choose one WhatsApp number for requests, and someone on that phone agrees to it. Use it only to answer about visits. Don’t send advertising through Proveo’s number, and don’t send anything about a person’s health. We may stop WhatsApp for a site if people complain or if Meta asks us to, and requests then come by email.</p>
    <h2>Your address</h2><p>You use an address that ends in {ROOT} while your plan is on. The address belongs to Proveo. You may not pick a name that passes for someone else’s. If your site is deleted, or stays paused for 12 months, we may free the address after writing to you.</p>
    <h2>Free days and Autopay</h2><p>Once we approve your site, you turn it on yourself, on the day you choose. It is free for {TRIAL_DAYS} days from that day. After that it costs the monthly price you saw when you turned on Autopay. Razorpay takes the payment through UPI Autopay or your card, and your bank tells you a day before. If the price changes, you decide again before a new price is charged.</p>
    <p>If a payment fails, your site stays open for {GRACE_DAYS} days while the bank tries again. When the plan ends, the site pauses. People then see only your name, address and phone number. Nothing is deleted.</p>
    <h2>Stopping</h2><p>You can stop Autopay any time from your page or your UPI app. The site stays open until the end of the days you paid for. We don’t refund part of a month, unless a payment was taken by mistake or the site was down for more than 3 days because of us.</p>
    <h2>When we may switch a site off</h2><p>We may switch a site off if it is false, unsafe, breaks these terms or an advertising rule, or if an authority or a court asks us to. We tell you why.</p>
    <h2>Questions</h2><p>Write to <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>.</p></main><Foot /></>);
}
