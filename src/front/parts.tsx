import { flat, LANG_NAME, parts } from "@/lib/answers";
import { BUILT_FROM, GST, ROOT, SUPPORT, TEST, TRIAL_DAYS, WA_OFF } from "@/lib/config";
import { FRONT } from "@/lib/front-words";
import { TRADE } from "@/lib/trades";
import { LANGS, TRADES, type TradeId } from "@/lib/types";
import { APPROVAL_DAYS } from "@/lib/workdays";
import { ARROW, chat, enquire, faqHtml, GO, it, steps, WAVE } from "./html";
import { Raw } from "./raw";

export type Price = { inr: number; set: boolean };
const rupees = (p: Price) => `₹${p.inr.toLocaleString("en-IN")}`;
export const priceText = (p: Price) => (p.set || TEST ? `${rupees(p)} a month${p.set ? "" : " (a test price, not decided yet)"}` : null);
/** Under the first button: the price, and when the free days start. */
export const priceLine = (p: Price) => { const m = priceText(p); return `${m ? `${m}. ` : ""}${TRIAL_DAYS} days free, from the day your site goes live.`; };

const asked = (p: Price) => parts({ amount: p.set || TEST ? rupees(p) : null, note: p.set ? "" : " (a test price, not decided yet)" });
/** What a page for one kind of business repeats from the front page. The rest is one tap away. */
const SHARED = ["cost", "gst", "cancel", "refund", "start", "check", "domain", "wrong", "change", "signin", "requests"];
/** The questions everyone asks, answered in the first sentence, in English. The same words go to search engines. What they say is in lib/answers.ts. */
export function questions(trade: TradeId, p: Price, home = false): [string, string][] {
  const all = asked(p);
  if (home) return flat(all);
  const cost = flat(all, "en", ["cost"])[0][1], own = FRONT[trade].faq.map(([q, a]): [string, string] => [q, a === "PRICE" ? cost : a]), said = own.some(([, a]) => a === cost);
  return [...own, ...flat(all, "en", SHARED.filter((id) => id !== "cost" || !said)).map(([q, a]): [string, string] => [a === cost ? "What does it cost?" : q, a])];
}
export const faqLd = (qs: [string, string][]) => ({ "@type": "FAQPage", mainEntity: qs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });

export const Statement = () => <Raw html={`<section class="statement" id="statement" aria-label="What we do"><div class="wrap"><p data-words="correct|fast|yours">Most small businesses don't need a bigger website. They need one that is correct, fast and in the language their customers speak. Build it yourself, or hand it to us.</p><p class="sign">Proveo Studio</p></div></section>`} />;

/** The fork in the road: build it yourself, or have it built. */
export function Ways({ open, price }: { open: boolean; price: Price }) {
  const m = priceText(price), li = (items: string[]) => `<ul class="ticks">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
  return <Raw html={`<section class="ways" id="ways" aria-labelledby="ways-h"><div class="wrap">
<div class="work-head"><div><p class="label" data-reveal>Two ways to get it</p><h2 id="ways-h" data-reveal style="--d:80ms">You build it, ${it("or we do.")}</h2></div><p data-reveal style="--d:160ms">One shop, class, clinic or kitchen is quickest to build yourself. Bigger or custom work comes to us.</p></div>
<div class="ways-in">
<article class="way way-self" data-reveal><p class="way-n">01</p><h3>Build it yourself</h3><p class="way-price">${m ? `<b>${rupees(price)}</b><span>a month, after ${TRIAL_DAYS} free days</span>` : `<b>${TRIAL_DAYS} days free</b><span>then one monthly price, shown before you say yes</span>`}</p>
${li(["Say what you do, or photograph your price list", "AI writes it in English, Marathi and Hindi, and draws it for your kind of business", "Change anything by asking, or by hand", `A person at Proveo checks it within ${APPROVAL_DAYS} working days`, `Your own address, like <b>yourname.${ROOT}</b>, or a domain you already own`, WA_OFF ? "Requests reach you by email" : "Requests reach your WhatsApp, or your email"])}
<div class="actions">${open ? `<a class="btn btn-light" href="/register" data-magnet>Start building ${ARROW}</a><a class="btn btn-ghost" data-signin href="/login">Sign in</a>` : `<a class="btn btn-light" href="/interest" data-magnet>Tell me when it opens ${ARROW}</a>`}</div>
<p class="way-note">The free days start on the day your site goes live. Building it uses none of them.</p></article>
<article class="way" data-reveal style="--d:110ms"><p class="way-n">02</p><h3>We build it for you</h3><p class="way-price">${BUILT_FROM ? `<b>From ₹${BUILT_FROM.toLocaleString("en-IN")}</b><span>with a written quote before any work starts</span>` : "<b>A written quote</b><span>before any work starts</span>"}</p>
${li(["Several branches or many pages", "Clinic pages with a printed rate board", "Web apps, bookings and staff logins", "UPI and card payments, straight to your bank", "Your domain and your content stay yours", "Monthly care, only if you want it"])}
<div class="actions"><a class="btn btn-primary" href="${enquire()}" data-magnet>Send an enquiry ${ARROW}</a><a class="btn btn-ghost" href="#work">What we build</a></div>
<p class="way-note">We reply by email, usually with a few questions first.</p></article>
</div></div></section>`} />;
}

const HOW: [string, string, [string, string][]][] = [
  ["self", "Build it yourself", [["Tell us, or show us", "Say what you do and what you charge, in any language. A photo of your price list works too."], ["Watch it appear", "AI writes the site in three languages and picks a drawing for it. Change anything by asking, or by hand."], ["A person checks it", `Someone at Proveo reads every word, within ${APPROVAL_DAYS} working days. You see the date it will be done by.`], ["You turn it on", `On the day you choose. Your ${TRIAL_DAYS} free days start then, and Autopay keeps it open after them.`]]],
  ["hand", "We build it for you", [["Tell us about the business", "What you sell, who your customers are, and a site you like if you have one."], ["Get a written quote", "The price, what’s included and the date, before any work starts."], ["Check the preview", "We build on a private link. Open it on your phone and ask for changes."], ["Go live, then upkeep", "We put it on your domain. Monthly care is there if you want us to make changes."]]],
];
export const How = ({ one }: { /** Only the first way, on the pages for one kind. */ one?: boolean }) => <Raw html={`<section class="how" id="how" aria-labelledby="how-h"><div class="wrap"${one ? "" : " data-tabs"}><p class="label" data-reveal>How it works</p><h2 id="how-h" data-reveal style="--d:80ms">From your price list ${it("to a live site.")}</h2>${one ? steps(HOW[0][2]) : `<div class="tabs" role="tablist" aria-label="Which way" data-reveal style="--d:140ms">${HOW.map(([k, t], i) => `<button type="button" role="tab" id="tab-${k}" aria-controls="pane-${k}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${t}</button>`).join("")}<span class="tab-line" aria-hidden="true"></span></div>${HOW.map(([k, , s], i) => `<div class="tab-pane" role="tabpanel" id="pane-${k}" aria-labelledby="tab-${k}"${i ? " hidden" : ""}>${steps(s)}</div>`).join("")}`}</div></section>`} />;

const mbar = '<div class="mbar"><i></i><i></i><i></i></div>';
export const Work = () => <Raw html={`<section class="work" id="work" aria-labelledby="work-h" data-peek-list><div class="wrap" style="position:relative">
<div class="work-head"><div><p class="label" data-reveal>What we build for you</p><h2 id="work-h" data-reveal style="--d:80ms">Four things, ${it("done properly.")}</h2></div><p data-reveal style="--d:160ms">Start with one. Most businesses add the next when they need it, and the same team looks after all of it.</p></div>
<ul class="rows">${([["/clinics", "clinic", "Clinic compliance pages", "Rates in Marathi, Hindi and English, itemised-bill promise and a privacy notice, for Maharashtra’s new clinic rules."], ["/websites", "web", "Business websites", "More pages or more branches, with call, WhatsApp and directions on every page."], ["/web-apps", "app", "Web apps and SaaS", "Logins, databases, dashboards and AI features, for a tool your team uses or a product you sell."], ["/payments", "pay", "Razorpay payments", "UPI, cards and netbanking on your site, payment links and monthly subscriptions, tested before they go live."]] as const).map(([href, id, t, d], i) => `<li data-reveal style="--d:${i * 60}ms"><a href="${href}" data-peek="${id}"><span class="n">0${i + 1}</span><span class="t">${t}</span><span class="d">${d}</span><span class="go">${GO}</span></a></li>`).join("")}</ul>
<div class="peek" aria-hidden="true"><div data-peek-pane="clinic"><img src="/front/img/clinic-neem.webp" width="640" height="382" alt="" loading="lazy"></div><div data-peek-pane="web"><img src="/front/img/classes-kites.webp" width="640" height="382" alt="" loading="lazy"></div>
<div data-peek-pane="app"><div class="pmini dark-mini">${mbar}<div class="mh">Today</div><div class="mgrid"><span style="--h:40"></span><span style="--h:70"></span><span style="--h:55"></span></div><div class="mrow"><span>Bookings</span><b>18</b></div><div class="mrow"><span>Staff on shift</span><b>4</b></div></div></div>
<div data-peek-pane="pay"><div class="pmini">${mbar}<div class="mh">Pay securely</div><div class="pay"><span><b>UPI</b><span>Selected</span></span><span><b>Card</b><span></span></span><span><b>Netbanking</b><span></span></span></div><span class="mbtn">Continue</span></div></div></div>
</div></section>`} />;

const ask = (id: string, q: string, text: string) => `<div class="yn"><span id="q-${id}">${text}</span><span class="yn-b" role="group" aria-labelledby="q-${id}"><button type="button" aria-pressed="false" data-q="${q}" data-v="yes">Yes</button><button type="button" aria-pressed="false" data-q="${q}" data-v="no">No</button></span></div>`;
export const Fit = ({ open, price }: { open: boolean; price: Price }) => <Raw html={`<section class="fit-sec" id="fit" aria-labelledby="fit-h"><div class="wrap">
<div class="fit-head"><div><p class="label" data-reveal>Not sure which way?</p><h2 id="fit-h" data-reveal style="--d:80ms">Find what fits you, ${it("in 30 seconds.")}</h2></div><p data-reveal style="--d:140ms">Answer a few questions, and we’ll show where we would start.</p></div>
<div class="fit" data-fit data-open="${open ? "yes" : "no"}" data-price="${priceLine(price)}" data-reveal style="--d:160ms"><div class="fit-qs"><p class="fit-q">What kind of business is it?</p>
<div class="chips" role="group" aria-label="Kind of business">${([["clinic", "Clinic or lab"], ["salon", "Salon"], ["classes", "Classes"], ["food", "Cafe or food"], ["gym", "Gym or yoga"], ["shop", "Shop"], ["home", "Repairs"], ["startup", "Startup or team"]]).map(([k, t]) => `<button type="button" aria-pressed="false" data-kind="${k}">${t}</button>`).join("")}</div>
${ask("hands", "hands", "Would you like to build it yourself?")}${ask("pay", "pay", "Do you want customers to pay online?")}${ask("log", "logins", "Do staff or customers need their own logins?")}</div>
<div class="fit-box"><div data-fit-out aria-live="polite"><p class="fit-empty">Pick your kind of business to see where we would start.</p></div><a class="btn btn-light fit-mail" data-fit-mail hidden href="/enquire">Send these answers ${ARROW}</a></div></div></div></section>`} />;

/** Someone asks, the owner taps once. */
const TapMail = () => <Raw html={`<section class="tap-sec" aria-labelledby="tap-h"><div class="wrap split"><div><p class="label" data-reveal>When a customer asks</p><h2 id="tap-h" data-reveal style="--d:80ms">Someone asks. ${it("You call back.")}</h2>
<p class="lead" data-reveal style="--d:140ms">People pick a day and a time you’re open. An email tells you at once, and their name and number are on your own page.</p><p class="muted" data-reveal style="--d:180ms;margin-top:14px">Answering with one tap on WhatsApp isn’t open yet. We’ll write to you when it is.</p></div>
<div class="chat" data-reveal style="--d:160ms" role="img" aria-label="Example: a business is told about a request by email and calls the customer back."><p class="in"><b>To you, by email</b>Someone asked for Monday, 10:30 am.<span class="taps"><i class="yes">See who asked</i></span></p><p class="out"><b>On your page</b>Meera Namuna, with a number to call.</p></div></div></section>`} />;
export const Tap = () => WA_OFF ? <TapMail /> : <Raw html={`<section class="tap-sec" aria-labelledby="tap-h"><div class="wrap split"><div><p class="label" data-reveal>When a customer asks</p><h2 id="tap-h" data-reveal style="--d:80ms">Someone asks. ${it("You tap once.")}</h2>
<p class="lead" data-reveal style="--d:140ms">Each request reaches one WhatsApp number that you choose. Confirm it, offer another time, or say that you’ll call. The answer goes back on WhatsApp too.</p><p class="muted" data-reveal style="--d:180ms;margin-top:14px">Not on WhatsApp? The request comes by email, and people can always ask for a phone call.</p></div>
<div class="chat" data-reveal style="--d:160ms" role="img" aria-label="Example: a business confirms a request with one tap, and the customer is told."><p class="in"><b>To you</b>Meera Namuna has asked for Monday, 10:30 am.<span class="taps"><i class="yes">Confirm</i><i>Another time</i><i>We will call</i></span></p><p class="out"><b>To Meera</b>Your visit on Monday at 10:30 am is confirmed.</p></div></div></section>`} />;

export function PriceBand({ open, price, here = "" }: { open: boolean; price: Price; /** "/" on pages that show only some of the questions. */ here?: string }) {
  const m = priceText(price);
  return <Raw html={`<section class="price-sec" id="price" aria-labelledby="price-h"><div class="aura aura-a" aria-hidden="true" style="left:auto;right:-20vw;top:0"></div><div class="wrap price-in"><div><p class="label" data-reveal>Price</p><h2 id="price-h" data-reveal style="--d:80ms">One price, ${it("said up front.")}</h2>
${m ? `<p class="big-price" data-reveal style="--d:140ms"><b>${rupees(price)}</b><span>a month${price.set ? "" : ", a test price"}${GST === "none" ? ", and no GST on top" : GST === "included" ? ", GST included" : ""}</span></p>` : ""}<p class="lead" data-reveal style="--d:180ms">Nothing to build it. Nothing for the first ${TRIAL_DAYS} days after it goes live. No card is asked for until then, and you can stop any time.</p>
<div class="actions" data-reveal style="--d:220ms">${open ? `<a class="btn btn-primary" href="/register" data-magnet>Start building ${ARROW}</a>` : `<a class="btn btn-primary" href="/interest" data-magnet>Tell me when it opens ${ARROW}</a>`}<a class="btn btn-ghost" href="${enquire("Website")}">Ask for a quote instead</a></div>
<p class="price-more" data-reveal style="--d:260ms"><a href="${here}#questions">Paying, cancelling and refunds, answered ${ARROW}</a></p></div>
<ol class="line-up" data-reveal style="--d:160ms"><li><b>You build it</b><span>Free, for as long as it takes</span></li><li><b>We check it</b><span>Up to ${APPROVAL_DAYS} working days. Uses none of your free days</span></li><li class="on"><b>You turn it on</b><span>Day 1 of ${TRIAL_DAYS} free days</span></li><li><b>Autopay starts</b><span>${m ? `${rupees(price)} on day ${TRIAL_DAYS + 1}, then once a month` : `On day ${TRIAL_DAYS + 1}, then once a month`}. You approve it once in your UPI app or with a card</span></li><li><b>If a payment fails</b><span>Your site stays open for 7 more days while the bank tries again</span></li><li><b>If you cancel</b><span>Press Stop Autopay on your Plan page. Your site stays open for the days you paid for. After that only your name, address and phone number stay up, and nothing you made is deleted</span></li></ol></div></section>`} />;
}

export const Marquee = () => { const row = (w: string[], c = "") => `<div class="mq-row${c}">${[...w, ...w].map((x) => `<span>${x}</span>`).join("")}</div>`; return <Raw html={`<div class="marquee" aria-hidden="true">${row(["Price lists in 3 languages", WA_OFF ? "Requests by email" : "Requests on WhatsApp", "Open or closed, live", "Menus with a basket", "Batches by day", "Printed rate boards", "Drawn for you", "Changed in a tap"])}${row(["Clinics", "Salons", "Coaching classes", "Cafes", "Home bakers", "Yoga studios", "Boutiques", "Repairs", "Photographers"], " rev")}</div>`} />; };

const faqSec = (left: string, right: string, attr = "") => `<section class="faq-sec" id="questions" aria-labelledby="faq-h"><div class="wrap faq-grid"${attr}><div class="faq-side"><p class="label" data-reveal>Questions</p><h2 id="faq-h" data-reveal style="--d:80ms">Before you ${it("start.")}</h2>${left}</div>${right}</div></section>`;
export const Faq = ({ qs }: { qs: [string, string][] }) => <Raw html={faqSec(`<p class="faq-more" data-reveal style="--d:140ms"><a href="/#questions">All questions, also in <span lang="mr">मराठी</span> and <span lang="hi">हिंदी</span> ${ARROW}</a></p>`, faqHtml(qs))} />;
/** Every question, by subject, in three languages. English stands first and needs no script; the other two are a tap away. */
export function FaqAll({ price }: { price: Price }) {
  const all = asked(price);
  return <Raw html={faqSec(`<div class="tabs faq-tabs" role="tablist" aria-label="Language of the answers">${LANGS.map((l, i) => `<button type="button" role="tab" id="tab-faq-${l}" lang="${l}" aria-controls="pane-faq-${l}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${LANG_NAME[l]}</button>`).join("")}<span class="tab-line" aria-hidden="true"></span></div>`,
    `<div>${LANGS.map((l, i) => `<div class="tab-pane faq-pane" role="tabpanel" id="pane-faq-${l}" lang="${l}" aria-labelledby="tab-faq-${l}"${i ? " hidden" : ""}>${all.map((x) => `<div class="faq-part" data-reveal><h3>${x.h[l]}</h3><div class="faq">${flat([x], l).map(([q, a]) => `<details><summary>${q}</summary><div><p>${a}</p></div></details>`).join("")}</div></div>`).join("")}</div>`).join("")}</div>`, " data-tabs")} />;
}

/** The last band: the same two ways again. */
export const Last = ({ open, trade }: { open: boolean; trade?: TradeId }) => <Raw html={`<section class="closing" id="contact" aria-labelledby="contact-h">${WAVE}<div class="glow" aria-hidden="true"></div><div class="wrap" style="position:relative;z-index:1"><p class="label" data-reveal>${open ? "Your turn" : "Opening soon"}</p><h2 id="contact-h" data-reveal style="--d:60ms">See your name ${it("on the board.")}</h2>
<p class="lead" data-reveal style="--d:120ms">${open ? "Type it in and start building. It costs nothing until your site has been live for 14 days." : "Building opens soon. Leave your name, and we write to you on the day you can build yours."}</p>
<div class="actions" data-reveal style="--d:180ms"><a class="btn btn-light" href="/${open ? "register" : "interest"}${trade ? `?trade=${trade}` : ""}" data-magnet>${open ? "Build it yourself" : "Tell me when it opens"} ${ARROW}</a><a class="btn btn-ghost" href="${enquire()}">Have us build it</a>${open ? `<a class="btn btn-ghost" href="/interest${trade ? `?trade=${trade}` : ""}">Not today? Leave your name</a>` : ""}</div>
<p class="closing-mail" data-reveal style="--d:240ms">Questions? <a href="mailto:${SUPPORT}">${SUPPORT}</a>${chat("WhatsApp us").replace(/^(?=.)/, " or ")}</p></div></section>`} />;

export const KindList = ({ but }: { but?: TradeId }) => <Raw html={`<section class="kinds-sec" aria-labelledby="kinds-h"><div class="wrap"><h2 id="kinds-h" class="kinds-h">${but ? "Something else?" : "Websites by kind of business"}</h2><ul class="kindlinks">${TRADES.filter((t) => t !== but).map((t) => `<li><a href="/for/${FRONT[t].path}">${t === "other" ? "Any small business" : TRADE[t].label}</a></li>`).join("")}</ul></div></section>`} />;
/** What a kind's site leaves out, and why. */
export const Leaves = ({ trade }: { trade: TradeId }) => { const r = FRONT[trade].rules; return <Raw html={`<section class="leaves" aria-labelledby="leaves-h"><div class="wrap split top"><div><p class="label" data-reveal>Kept honest</p><h2 id="leaves-h" data-reveal style="--d:80ms">${r.h}</h2><p class="lead" data-reveal style="--d:140ms">${r.p}</p></div><dl class="does" data-reveal style="--d:120ms">${r.list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div></section>`} />; };
