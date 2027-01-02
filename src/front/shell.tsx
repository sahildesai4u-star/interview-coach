import type { ReactNode } from "react";
import { INTERVIEW, SUPPORT } from "@/lib/config";
import { FRONT } from "@/lib/front-words";
import { TRADE } from "@/lib/trades";
import { TRADES } from "@/lib/types";
import { BRANDMARK, BUBBLE, chat, enquire, esc } from "./html";
import { Raw } from "./raw";

const NAV: [string, string][] = [["/#samples", "Samples"], ["/#price", "Price"], ["/clinics", "Clinics"], ["/websites", "Websites"], ["/web-apps", "Web apps"], ["/payments", "Payments"]];
const link = (at: string) => ([href, text]: [string, string]) => `<a href="${href}"${href === at ? ' aria-current="page"' : ""}>${text}</a>`;

const header = (at: string, solid: boolean) => `<a class="skip" href="#main">Skip to content</a>
<header class="site-header${solid ? " solid" : ""}"><div class="wrap bar">
<a class="brand" href="/" aria-label="Proveo Studio home">${BRANDMARK}</a>
<nav class="nav" aria-label="Main">${NAV.map(link(at)).join("")}<span class="nav-line" aria-hidden="true"></span></nav>
<div class="cta-wrap"><a class="signin" data-signin href="/login">Sign in</a><a class="btn btn-primary" href="/register" data-magnet>Build your site</a>
<details class="menu"><summary aria-label="Open menu"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></summary>
<div class="panel"><a href="/"${at === "/" ? ' aria-current="page"' : ""}>Home</a>${NAV.map(link(at)).join("")}<a data-signin href="/login">Sign in</a><a class="btn btn-primary" href="/register">Build your site</a><a class="btn btn-ghost" href="/enquire">Have us build it</a></div></details></div>
</div></header>`;

const column = (title: string, items: [string, string][]) => `<nav aria-label="${title}"><h2>${title}</h2><ul>${items.map(([h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join("")}</ul></nav>`;
const FOOTER = `<footer class="site-footer"><div class="wrap"><div class="foot">
<div><a class="brand" href="/" aria-label="Proveo Studio home">${BRANDMARK}</a>
<p style="margin-top:16px;max-width:26rem">Websites for small businesses. Build yours with AI, or have us build it.</p>
<p style="margin-top:14px"><a href="mailto:${SUPPORT}">${SUPPORT}</a></p>${chat(`${BUBBLE} WhatsApp us`, "foot-chat")}</div>
${column("Build it yourself", TRADES.map((t) => [`/for/${FRONT[t].path}`, t === "other" ? "Any small business" : TRADE[t].label]))}
${column("We build it", [["/clinics", "Clinic pages"], ["/websites", "Business websites"], ["/web-apps", "Web apps and SaaS"], ["/payments", "Razorpay payments"], ["/enquire", "Send an enquiry"]])}
${column("More", [["/get-found-on-google", "Get found on Google"], ["/clinics/maharashtra-bill", "Maharashtra clinic bill"], ["/interest", "Leave your name"], ["/terms", "Terms"], ["/privacy", "Privacy"], [INTERVIEW, "Interview practice"]])}
</div><div class="foot-base"><span>&copy; <span data-year>${new Date().getFullYear()}</span> Proveo Studio, a service of Proveo.</span><span>We don’t give medical or legal advice.</span></div></div></footer>`;

/** The menu, the page and the foot. `stick` is the button that stays in reach on phones; pages that are a form have none. */
export function Shell({ at, staged, stick, children }: { at: string; /** Opens on the liquid stage, so the menu starts clear. */ staged?: boolean; stick?: "build" | "enquire"; children: ReactNode }) {
  return (<>
    <Raw html={header(at, !staged)} />
    <main id="main" className={staged ? undefined : "innerpage"}>{children}</main>
    <Raw html={FOOTER + (stick ? `<div class="mcta" inert><a class="btn btn-primary" href="${stick === "build" ? "/register" : enquire()}">${stick === "build" ? "Build your site" : "Send an enquiry"}</a>${chat(`${BUBBLE} WhatsApp`, "btn btn-ghost chat-bar", "WhatsApp us")}</div>` : "") + chat(`${BUBBLE} WhatsApp`, "chat-float", "WhatsApp us")} />
  </>);
}
