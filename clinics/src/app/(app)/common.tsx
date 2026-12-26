import Link from "next/link";
import { INTERVIEW, ROOT, STUDIO, SUPPORT, TEST } from "@/lib/config";
import { FRONT } from "@/lib/front-words";
import { TRADE } from "@/lib/trades";
import { TRADES, type TradeId } from "@/lib/types";
import { InterestForm } from "./interest/form";
import { Months } from "./months";

export type Price = { inr: number; set: boolean };
export const priceText = (p: Price) => (p.set || TEST ? `₹${p.inr.toLocaleString("en-IN")} a month${p.set ? "" : " (a test price, not decided yet)"}` : null);
/** The questions everyone asks, answered in the first sentence. The same words go to search engines. */
export function questions(trade: TradeId, p: Price): [string, string][] {
  const m = priceText(p), cost = m ? `Nothing to build it, and nothing for the first 14 days after you turn it on. After that it is ${m}, by Autopay, and you can stop any time.` : "Nothing to build it, and nothing for the first 14 days after you turn it on. You see the monthly price before you turn on Autopay, and you can stop any time.";
  const own = FRONT[trade].faq.map(([q, a]): [string, string] => [q, a === "PRICE" ? cost : a]);
  return [...own, ...(own.some(([, a]) => a === cost) ? [] : [["What does it cost?", cost] as [string, string]]),
    ["When do the 14 free days start?", "On the day you turn your site on, and not before. Building it, and waiting for our check, uses none of them."],
    ["How long does the check take?", "Up to 2 working days, Monday to Friday, public holidays left out. You see the date it will be done by as soon as you send your site in."],
    ["Can I use my own domain?", `For now every business gets an address under ${ROOT}. Using a domain that you already own is planned next.`],
    ["What if AI gets something wrong?", "It may only use what you tell it, and it asks when something is missing. Prices read from a photo need your tick. Then you check the site, and so do we."],
    ["Can I change my prices later?", "Yes, any time, and prices, hours and the notice line go live at once. New wording or a new photo is checked first."],
    ["How do I sign in?", "With Google, or with a code we send to your email. There is no password. You can add an authenticator app as a second step."],
    ["Who can see the requests people send me?", "Only you. They are deleted after 90 days. If you use WhatsApp, the messages also pass through WhatsApp."]];
}
/** What the pages for every kind share, from the four steps down to the last button. */
export function Rest({ trade, price, front, open }: { trade: TradeId; price: Price; front?: boolean; open: boolean }) {
  const m = priceText(price), qs = questions(trade, price);
  return (<>
    <section className="band white" id="how"><div className="in">
      <h2>From a photo of your price list to a live site</h2>
      <ol className="steps">
        <li><h3>You build it</h3><p>Say what you do, or photograph your price list. AI makes the site while you watch. Change anything by asking or by hand.</p></li>
        <li><h3>A person checks it</h3><p>Someone at Proveo reads every word. It takes up to 2 working days, and you see the date it will be done by.</p></li>
        <li><h3>You turn it on</h3><p>On the day you choose. That is when your 14 free days start, and not before.</p></li>
        <li><h3>Autopay keeps it open</h3><p>{m ? `${m}, from the 15th day.` : "You see the monthly price before you say yes."} Stop any time.</p></li>
      </ol>
    </div></section>
    <section className="band"><div className="in wapitch">
      <div><h2>Someone asks. You tap once.</h2><p>Each request reaches one WhatsApp number that you choose. Confirm it, offer another time or say that you’ll call. The answer goes back on WhatsApp too.</p><p>Not on WhatsApp? The request comes by email, and people can always ask for a phone call.</p></div>
      <div className="bubbles" role="img" aria-label="Example: a business confirms a request with one tap, and the customer is told."><p><b>To you</b>Meera Namuna has asked for Monday, 10:30 am.<span>Confirm</span><span>Another time</span><span>We will call</span></p><p className="to"><b>To Meera</b>Your visit on Monday at 10:30 am is confirmed.</p></div>
    </div></section>
    <section className="band white"><div className="in"><h2>Open for as long as Autopay is on</h2><p className="lead">You approve it once in your UPI app or with a card. No card is asked for during the free days.</p><Months /></div></section>
    <section className="band white faq0"><div className="in faq"><h2>Questions people ask</h2><div>{qs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></div></section>
    <section className="band yellowish" id="interest"><div className="in later"><div><h2>{open ? "Not ready yet? Leave your name" : "Building opens soon. Leave your name"}</h2><p>No account and no payment. {open ? "Someone at Proveo writes or calls once, around the time you pick." : "We write to you on the day you can build yours."} We don’t pass your details on. We delete them after a year.</p></div><InterestForm trade={trade} soon={!open} /></div></section>
    <section className="band blue last"><div className="in"><h2>See your name on the board</h2>{open ? <Link className="btn yellow" href={`/register?trade=${trade}`}>Start building</Link> : <Link className="btn yellow" href={`/interest?trade=${trade}`}>Tell me when it opens</Link>}<p>{open && <>Already built yours? <Link href="/login">Sign in to turn it on</Link>. </>}Questions? Write to <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>.</p></div></section>
    <section className="band next"><div className="in">
      <a href={STUDIO}><h3>Want it built for you?</h3><p>Proveo Studio designs and builds bigger websites by hand, for hospitals, chains and anyone who would rather not do it themselves.</p><span>Go to Proveo Studio</span></a>
      <a href={INTERVIEW}><h3>Have an interview coming up?</h3><p>Proveo began as interview practice, and it still is. Answer real questions out loud and get a report on how you did.</p><span>Go to interview practice</span></a>
    </div></section>
    {front && <section className="band white kindlist"><div className="in"><h2>Websites by kind of business</h2><ul>{TRADES.map((t) => <li key={t}><Link href={`/for/${FRONT[t].path}`}>{TRADE[t].label}</Link></li>)}</ul></div></section>}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }).replace(/</g, "\\u003c") }} />
  </>);
}
