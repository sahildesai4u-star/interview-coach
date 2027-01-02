// Small pieces of the front pages that are plain HTML. They are written as text, not as React parts, for one reason: the script that
// moves the pages (public/front/motion.js) may then split words, count figures and draw waves inside them without React objecting.
// Nothing a visitor types ever goes in here.
import { CHAT, SUPPORT } from "../lib/config.ts";

export const RING = '<svg class="ring-o" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14.5" fill="none" stroke-width="7"/><circle cx="20" cy="20" r="14.5" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="68 91" transform="rotate(-90 20 20)"/></svg>';
export const ARROW = '<span class="arrow" aria-hidden="true">&rarr;</span>';
export const GO = '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const TICK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3 3 7-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const WAVE = '<svg class="wave-top" data-wave viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="wv-back"/><path class="wv-front"/></svg>';
export const BRANDMARK = `<span class="wordmark" aria-hidden="true">prove${RING}</span><span class="studio-tag">Studio</span>`;

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** An accent word in the serif italic. */
export const it = (word: string) => `<em class="it">${word}</em>`;
/** Headline lines that rise into place one after the other. */
export const lines = (...parts: string[]) => parts.map((p, i) => `<span class="line"><span style="--d:${120 + i * 110}ms">${p}</span></span>`).join("");
/** The enquiry form, with a service already ticked and an optional first line for the message. */
export const enquire = (need = "", about = "") => { const q = [need && `need=${encodeURIComponent(need)}`, about && `about=${encodeURIComponent(about)}`].filter(Boolean); return `/enquire${q.length ? `?${q.join("&amp;")}` : ""}`; };
const mailto = (subject: string) => `mailto:${SUPPORT}?subject=${encodeURIComponent(subject)}`;

/** A speech bubble, for writing to Proveo on WhatsApp. */
export const BUBBLE = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.6a7.2 7.2 0 0 0-6.2 10.9L2.8 17.2l3.8-1A7.2 7.2 0 1 0 10 2.6Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7 8.6h6M7 11.4h3.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
/** Opens a chat with Proveo on WhatsApp, its first line already typed. Nothing is sent until the visitor presses send there.
 *  Without a number it gives nothing at all, so a page never shows a button that leads nowhere. */
export const chat = (inside: string, cls = "", label = "", to = CHAT) => to ? `<a${cls ? ` class="${cls}"` : ""} href="https://wa.me/${to}?text=${encodeURIComponent("Hello Proveo Studio, I have a question about a website.")}" target="_blank" rel="noopener"${label ? ` aria-label="${label}"` : ""}>${inside}</a>` : "";

/** The liquid stage: a green panel with a moving edge on one side, the words on the other. Moving between pages whose panels sit on
 *  opposite sides sweeps the panel across. */
export const stage = (side: "left" | "right", art: string, panel: string, note = "") => `<section class="lstage" data-side="${side}" data-holo-zone aria-label="Introduction">
<svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path class="lq-back"/><path class="lq-front"/></svg>
<div class="st-art" style="--lx:${side === "right" ? "0%" : "85.19%"}"><div class="aura aura-a" aria-hidden="true"></div><div class="grid-bg" aria-hidden="true"></div><div class="st-art-in">${art}</div></div>
<div class="st-panel" style="--lx:${side === "right" ? "117.39%" : "0%"}"><svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg><div class="st-panel-in">${panel}${note ? `<p class="panel-note fade" style="--d:1000ms">${note}</p>` : ""}</div></div>
</section>`;

export const serviceArt = (n: string, crumb: string, eyebrow: string, h1: string, lead: string, actions: string) => `<p class="crumbs fade" style="--d:0ms"><a href="/">Home</a> <span aria-hidden="true">/</span> ${crumb}</p>
<p class="eyebrow fade" style="--d:60ms"><span class="sn">${n} / 04</span>${eyebrow}</p>
<h1 class="svc-title">${h1}</h1>
<p class="lead fade" style="--d:420ms">${lead}</p>
<div class="actions fade" style="--d:540ms">${actions}</div>`;

/** The green band at the foot of a page about work we do by hand. */
export const closing = (subject: string, need: string, heading: string, text: string, afterAlt = false) => `<section class="closing${afterAlt ? " after-alt" : ""}" id="contact" aria-labelledby="contact-h">${WAVE}<div class="glow" aria-hidden="true"></div>
<div class="wrap" style="position:relative;z-index:1">
<p class="label" data-reveal>Start a project</p>
<h2 id="contact-h" data-reveal style="--d:60ms">${heading}</h2>
<p class="lead" data-reveal style="--d:120ms">${text}</p>
<a class="mail-big" href="${mailto(subject)}" data-reveal style="--d:180ms">${SUPPORT} ${ARROW}</a>
<div class="actions" data-reveal style="--d:240ms"><a class="btn btn-light" href="${enquire(need)}" data-magnet>Send an enquiry ${ARROW}</a><button class="copy" type="button" data-copy="${SUPPORT}">Copy address</button>${chat(`${BUBBLE} WhatsApp us`, "btn btn-ghost")}</div>
</div></section>`;

export const faqHtml = (items: [string, string][]) => `<div class="faq" data-reveal style="--d:120ms">${items.map(([q, a]) => `<details><summary>${q}</summary><div><p>${a}</p></div></details>`).join("")}</div>`;
export const steps = (items: [string, string][]) => `<ol class="how-steps" data-progress>${items.map(([h, p], i) => `<li data-reveal style="--d:${i * 90}ms"><h3>${h}</h3><p>${p}</p></li>`).join("")}</ol>`;
export const stamp = (top: string, mid: string, bottom: string, cls = "") => `<span class="stamp ${cls}" aria-hidden="true"><span>${top}</span><b>${mid}</b><span>${bottom}</span></span>`;
