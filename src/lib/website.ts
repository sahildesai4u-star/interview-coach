import "server-only";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";

// Reads the clinic's present website, after the clinic has said that it is theirs. A pasted address is not to be trusted, so only public
// addresses are opened, each connection is checked again at the moment it is made, and size, time and the number of pages are capped.

export function isPrivate(ip: string): boolean {
  if (net.isIPv4(ip)) { const [a, b, c] = ip.split(".").map(Number); return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 192 && b === 0 && (c === 0 || c === 2)) || (a === 198 && (b === 18 || b === 19)) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113) || a >= 224; }
  const s = ip.toLowerCase(), v4 = /(?:^|:)(\d+\.\d+\.\d+\.\d+)$/.exec(s)?.[1];
  if (v4) return isPrivate(v4) || !s.startsWith("::ffff:");
  // Only the public block (2000::/3) is opened, without the parts that carry other networks inside them.
  return !/^[23]/.test(s) || /^(2001:0?db8|2001:0{0,4}:|2002:)/.test(s);
}
const lookup: net.LookupFunction = (host, o, done) => dns.lookup(host, { all: true, family: 0 }, (e, list) => {
  if (e) return done(e, "", 4);
  if (!list.length || list.some((x) => isPrivate(x.address))) return done(Object.assign(new Error("Private address"), { code: "EPRIVATE" }), "", 4);
  return (o as { all?: boolean }).all ? (done as unknown as (e: null, l: dns.LookupAddress[]) => void)(null, list) : done(null, list[0].address, list[0].family);
});
const OWN = /(^|\.)(proveo\.in|vercel\.app|localhost|internal|local)$/i;
export function siteUrl(v: string): URL | null {
  try {
    const t = v.trim(), u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`), h = u.hostname;
    return /^https?:$/.test(u.protocol) && !u.username && !u.password && !u.port && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(h) && !net.isIP(h) && !OWN.test(h) ? u : null;
  } catch { return null; }
}
const MAX = 1_200_000;
function get(u: URL, left = 4): Promise<{ url: URL; html: string } | null> {
  return new Promise((ok) => {
    const req = (u.protocol === "https:" ? https : http).get(u, { lookup, timeout: 7000, headers: { "user-agent": "ProveoSites/1.0 (reads a business's own site at its request)", accept: "text/html", "accept-encoding": "gzip, br", "accept-language": "en,mr,hi" } }, (r) => {
      const to = r.headers.location;
      if (r.statusCode && r.statusCode >= 300 && r.statusCode < 400 && to) { r.resume(); let n: URL | null = null; try { n = siteUrl(new URL(to, u).toString()); } catch { /* not an address */ } return ok(n && left > 0 ? get(n, left - 1) : null); }
      if (r.statusCode !== 200 || !/text\/html|xhtml/.test(r.headers["content-type"] || "")) { r.resume(); return ok(null); }
      const enc = r.headers["content-encoding"], s = enc === "gzip" ? r.pipe(zlib.createGunzip()) : enc === "br" ? r.pipe(zlib.createBrotliDecompress()) : r, bits: Buffer[] = []; let n = 0;
      s.on("data", (b: Buffer) => { n += b.length; bits.push(b); if (n > MAX) { req.destroy(); done(); } }); s.on("end", done); s.on("error", () => ok(null));
      function done() { ok({ url: u, html: Buffer.concat(bits).toString("utf8").slice(0, MAX) }); }
    });
    req.on("timeout", () => req.destroy(new Error("slow"))); req.on("error", () => ok(null));
  });
}
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", rsquo: "’", lsquo: "‘", ndash: "-", mdash: "-", "#39": "'", bull: "•", copy: "©" };
const DROP = new Set(["script", "style", "noscript", "svg", "template", "iframe", "form", "select"]), LINE = new Set(["p", "div", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "section", "td", "th", "br"]);
/** Reads the tags once from start to end, so that a page made of half-open tags can't keep the server busy. */
function bare(html: string): string {
  const low = html.toLowerCase(), out: string[] = [], gone = new Set<string>();
  let i = 0;
  while (i < html.length) {
    const t = html.indexOf("<", i);
    if (t < 0) { out.push(html.slice(i)); break; }
    out.push(html.slice(i, t));
    if (low.startsWith("<!--", t)) { const e = low.indexOf("-->", t + 4); if (e < 0) break; out.push(" "); i = e + 3; continue; }
    const e = low.indexOf(">", t + 1); if (e < 0) break;
    const m = /^<(\/?)([a-z][a-z0-9]*)/.exec(low.slice(t, t + 24)), name = m?.[2] ?? "";
    i = e + 1;
    if (m && !m[1] && DROP.has(name) && !gone.has(name)) { const c = low.indexOf(`</${name}`, i); if (c < 0) gone.add(name); else { const z = low.indexOf(">", c); i = z < 0 ? html.length : z + 1; } }
    out.push(LINE.has(name) && (m![1] || name === "br") ? "\n" : " ");
  }
  return out.join("");
}
/** The links of a page with the words on them, found in one pass as well. */
function* linksIn(html: string): Generator<[string, string]> {
  const low = html.toLowerCase();
  for (let i = low.indexOf("<a"); i >= 0; i = low.indexOf("<a", i)) {
    const e = low.indexOf(">", i); if (e < 0) return;
    const tag = html.slice(i, Math.min(e, i + 2000)), href = /^<a\s/i.test(tag) ? /\shref\s*=\s*["']([^"'#]+)["']/i.exec(tag)?.[1] : undefined;
    if (href) yield [href, html.slice(e + 1, e + 201).split(/<\/a/i)[0]];
    i = e + 1;
  }
}
/** The words of a page, without menus' code, styles, forms or anything hidden in comments. */
export const textOf = (html: string) => bare(html)
  .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) => ENT[e.toLowerCase()] ?? (/^#x/i.test(e) ? String.fromCodePoint(Math.min(parseInt(e.slice(2), 16) || 32, 0x10ffff)) : e[0] === "#" ? String.fromCodePoint(Math.min(Number(e.slice(1)) || 32, 0x10ffff)) : m)).replace(/[ \t\u00a0]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
const USEFUL = /about|doctor|team|service|treatment|speciali|facilit|fee|charge|rate|price|timing|contact|location|clinic/i;

/** Up to four pages of one website as plain text, the home page first. Null when it can't be read. */
export async function readSite(address: string): Promise<{ host: string; pages: number; text: string } | null> {
  const u = siteUrl(address); if (!u) return null;
  const home = (await get(u)) ?? (u.protocol === "https:" ? await get(new URL(u.toString().replace(/^https/, "http"))) : null);
  if (!home) return null;
  const host = home.url.hostname.replace(/^www\./, ""), seen = new Set([home.url.pathname]), links: URL[] = [];
  for (const m of linksIn(home.html)) {
    try { const x = new URL(m[0], home.url); if (siteUrl(x.toString()) && x.hostname.replace(/^www\./, "") === host && !seen.has(x.pathname) && !/\.(pdf|jpe?g|png|zip|docx?)$/i.test(x.pathname) && USEFUL.test(`${x.pathname} ${m[1].replace(/<[^<>]*>/g, "")}`)) { seen.add(x.pathname); links.push(x); } } catch { /* not an address */ }
    if (links.length >= 3) break;
  }
  const more = await Promise.all(links.map((x) => get(x))), all = [home, ...more.filter((x): x is { url: URL; html: string } => Boolean(x))];
  // Menus and footers repeat on every page; each line is kept once.
  const once = new Set<string>(), text = all.map((p) => textOf(p.html).split("\n").filter((l) => l.length > 1 && !once.has(l) && once.add(l)).join("\n")).join("\n\n").slice(0, 14000);
  return text.length > 80 ? { host, pages: all.length, text } : null;
}
