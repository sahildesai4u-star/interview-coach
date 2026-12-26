import { APP_HOST, BRAND, INTERVIEW, STUDIO, SUPPORT, TRIAL_DAYS } from "@/lib/config";
import { FRONT } from "@/lib/front-words";
import { TRADE } from "@/lib/trades";
import { TRADES } from "@/lib/types";
/** A plain summary for AI assistants: what this is, for whom, and where each answer stands. */
export const GET = () => new Response(`# ${BRAND}, by Proveo

> ${BRAND} lets small businesses in India build a website at their own address under ${APP_HOST}. The owner gives prices and timings in any language, or a photo of the price list. AI writes the site in English, Marathi and Hindi, and a person at Proveo checks it within 2 working days. The ${TRIAL_DAYS} free days start on the day the owner turns the site on. After that a monthly Autopay keeps it open, and it can be stopped any time.

Proveo is based in Navi Mumbai, India. Questions: ${SUPPORT}

## Pages by kind of business
${TRADES.map((t) => `- [${TRADE[t].label}](https://${APP_HOST}/for/${FRONT[t].path}): ${TRADE[t].pitch}`).join("\n")}

## Other
- [Leave your name](https://${APP_HOST}/interest): for owners who aren't ready to build yet
- [Terms](https://${APP_HOST}/terms) and [privacy](https://${APP_HOST}/privacy)

## Proveo's other sites
- [Interview practice](${INTERVIEW}): AI mock interviews, spoken English and typing tests
- [Proveo Studio](${STUDIO}): websites designed and built by hand
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
