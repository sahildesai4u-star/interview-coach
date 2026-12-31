import { APP_HOST, BRAND, INTERVIEW, SUPPORT, TRIAL_DAYS } from "@/lib/config";
import { flat, parts } from "@/lib/answers";
import { byMail, FRONT } from "@/lib/front-words";
import { TRADE } from "@/lib/trades";
import { TRADES } from "@/lib/types";
/** A plain summary for AI assistants: what this is, for whom, and where each answer stands. */
export const GET = () => new Response(`# ${BRAND}

> ${BRAND} (${APP_HOST}) makes websites for small businesses in India, in two ways. Owners can build one themselves: they give prices and timings in any language, or a photo of the price list, and AI writes the site in English, Marathi and Hindi at their own address under ${APP_HOST}. They can also connect a domain they already own. A person at Proveo checks it within 2 working days, and the ${TRIAL_DAYS} free days start on the day the owner turns the site on. After that a monthly Autopay keeps it open, and it can be stopped any time. Or Proveo builds it by hand, for bigger or custom work, with a written quote before work starts.

${BRAND} is a service of Proveo, based in Navi Mumbai, Maharashtra, India. Questions: ${SUPPORT}

## Paying and cancelling
${flat(parts({ amount: null }), "en", ["gst", "extra", "pay", "cancel", "after", "refund"]).map(([q, a]) => `- ${q} ${a}`).join("\n")}
- More answers, also in Marathi and Hindi: https://${APP_HOST}/#questions

## Build it yourself, by kind of business
${TRADES.map((t) => `- [${TRADE[t].label}](https://${APP_HOST}/for/${FRONT[t].path}): ${byMail(TRADE[t].pitch)}`).join("\n")}

## Built for you
- [Clinic pages](https://${APP_HOST}/clinics): rates in Marathi, Hindi and English, itemised bill format and privacy notice
- [Business websites](https://${APP_HOST}/websites)
- [Web apps and SaaS](https://${APP_HOST}/web-apps)
- [Razorpay payment setup](https://${APP_HOST}/payments)
- [Send an enquiry](https://${APP_HOST}/enquire)

## Guides
- [Maharashtra clinic bill explained](https://${APP_HOST}/clinics/maharashtra-bill)
- [Get found on Google in Navi Mumbai](https://${APP_HOST}/navi-mumbai): free checklist

## Other
- [Leave your name](https://${APP_HOST}/interest): for owners who aren't ready to build yet
- [Terms](https://${APP_HOST}/terms) and [privacy](https://${APP_HOST}/privacy)
- [Interview practice](${INTERVIEW}): Proveo's separate site for AI mock interviews
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
