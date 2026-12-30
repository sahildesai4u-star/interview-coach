import { BRAND } from "./config.ts";
import type { Letter } from "./types.ts";

// Every email looks like the business's own street board: its name on painted yellow, how far the site has come, one thing to do,
// and the address on a blue enamel plate. Old email programs understand only tables and inline styles, so that is what this uses.
const C = { wall: "#dbe9f1", blue: "#0b3ba7", yellow: "#ffc91f", ink: "#0c1b3d", soft: "#43547a", line: "#c9d6e4", green: "#2e7d6b", red: "#b3261e", white: "#ffffff" };
const HEAD = `Khand,'Arial Narrow',Arial,Helvetica,sans-serif`, BODY = `Hind,'Segoe UI',Arial,Helvetica,sans-serif`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const STEPS = ["Applied", "Built", "With us", "Approved", "On"];
const EDGE = { good: C.green, wait: C.yellow, stop: C.red, plain: C.blue };

/** Written out on every email so that a reply, a search or a phone call finds the right clinic. */
export const refOf = (id: string) => `PS-${id.slice(0, 6).toUpperCase()}`;
export const subjectOf = (l: Letter) => `${l.to === "proveo" ? `Sites: ${l.subject}` : `${l.clinic}: ${l.subject}`}`.slice(0, 120) + ` [${l.ref}]`;

export function render(l: Letter, o: { base: string; support: string; test?: string }) {
  const p = (html: string, more = "") => `<p style="margin:0 0 16px;font:400 17px/1.55 ${BODY};color:${C.ink};${more}">${html}</p>`;
  const cell = (i: number) => { const on = l.step! > i, now = l.step === i + 1; return `<td width="20%" style="padding:0 3px;vertical-align:top"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td height="10" style="height:10px;line-height:10px;font-size:0;background:${on ? C.green : C.line};border-radius:3px">&nbsp;</td></tr></table><div style="font:${now ? 700 : 400} 14px/1.4 ${BODY};color:${on ? C.ink : C.soft};padding-top:5px">${STEPS[i]}</div></td>`; };
  const url = l.button ? `${o.base}${l.button.path}` : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(subjectOf(l))}</title></head>
<body style="margin:0;padding:0;background:${C.wall}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(l.preview)}${"&#8199;&#847; ".repeat(30)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.wall}"><tr><td align="center" style="padding:20px 12px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px">
${o.test ? `<tr><td style="background:${C.ink};color:#ffffff;font:400 15px/1.45 ${BODY};padding:10px 18px;border-radius:6px">${esc(o.test)}</td></tr><tr><td height="14" style="height:14px;font-size:0">&nbsp;</td></tr>` : ""}
<tr><td style="background:${C.yellow};padding:6px;border-radius:5px 5px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="border:3px solid ${C.blue};border-radius:3px;padding:16px 18px 14px">
<div style="font:700 30px/1.1 ${HEAD};color:${C.blue}">${esc(l.clinic)}</div><div style="font:600 15px/1.4 ${BODY};color:${C.ink};padding-top:4px">${l.to === "proveo" ? `${BRAND}, for the Proveo team` : "Your website with Proveo"}</div></td></tr></table></td></tr>
<tr><td height="9" style="height:9px;line-height:9px;font-size:0;background:#8fa5b6">&nbsp;</td></tr>
<tr><td style="background:${C.white};padding:30px 28px 26px;border-top:5px solid ${EDGE[l.tone]}">
${l.step ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 26px"><tr>${STEPS.map((_, i) => cell(i)).join("")}</tr></table>` : ""}
<h1 style="margin:0 0 14px;font:700 31px/1.12 ${HEAD};color:${C.ink}">${esc(l.heading)}</h1>
${l.paras.map((x) => p(esc(x).replace(/\n/g, "<br>"))).join("")}
${l.quote ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px"><tr><td width="6" style="width:6px;background:${C.yellow};font-size:0">&nbsp;</td><td style="background:#f3f7fa;padding:14px 18px"><div style="font:600 14px/1.4 ${BODY};color:${C.soft}">${esc(l.quote.by)}</div><div style="font:400 17px/1.55 ${BODY};color:${C.ink}">${esc(l.quote.text).replace(/\n/g, "<br>")}</div></td></tr></table>` : ""}
${l.rows?.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:2px 0 22px">${l.rows.map(([a, b]) => `<tr><td style="padding:9px 14px 9px 0;border-bottom:1px solid ${C.line};font:400 15px/1.45 ${BODY};color:${C.soft};vertical-align:top;width:34%">${esc(a)}</td><td style="padding:9px 0;border-bottom:1px solid ${C.line};font:600 16px/1.45 ${BODY};color:${C.ink};vertical-align:top">${esc(b)}</td></tr>`).join("")}</table>` : ""}
${l.button ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 6px"><tr><td style="background:${C.blue};border-radius:6px"><a href="${esc(url)}" style="display:inline-block;padding:14px 28px;font:600 18px/1.2 ${BODY};color:#ffffff;text-decoration:none">${esc(l.button.label)}</a></td></tr></table>` : ""}
</td></tr>
<tr><td height="12" style="height:12px;line-height:12px;font-size:0;background:#a9bac8;border-radius:0 0 4px 4px">&nbsp;</td></tr>
<tr><td align="center" style="padding:16px 0 0"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${C.blue};border-radius:6px;padding:3px"><div style="border:2px solid #ffffff;border-radius:4px;padding:7px 22px;font:600 17px/1.3 ${BODY};color:#ffffff"><span style="color:#ffffff;text-decoration:none">${esc(l.address).replace(/\./g, "&#8203;.")}</span></div></td></tr></table></td></tr>
<tr><td align="center" style="padding:18px 12px 0;font:400 14px/1.55 ${BODY};color:${C.soft}">${l.to === "proveo" ? "Reply to this email to write to them." : `Reply to this email and it reaches us at <a href="mailto:${o.support}" style="color:${C.blue}">${o.support}</a>.`}<br>Your reference is ${l.ref}. Sent by Proveo, Navi Mumbai.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [o.test, l.heading, ...l.paras, l.quote && `${l.quote.by}\n"${l.quote.text}"`, l.rows?.map(([a, b]) => `${a}: ${b}`).join("\n"), l.button && `${l.button.label}: ${url}`, l.to === "proveo" ? "Reply to this email to write to them." : `Reply to this email and it reaches us at ${o.support}.`, `${l.address}\nReference ${l.ref}`].filter(Boolean).join("\n\n");
  return { subject: subjectOf(l), html, text };
}
