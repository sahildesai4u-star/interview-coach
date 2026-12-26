// What a pasted Google Maps link says by itself, before anything is asked of Google.
export type Spot = { name: string; at: { lat: number; lng: number } | null; cid: string; place: string };

const GOOGLE = /^(www\.|maps\.)?google\.(com|co\.in)$/, SHORT = new Set(["maps.app.goo.gl", "goo.gl", "g.page", "share.google"]);
/** Only Google's own addresses are ever opened, and only over https. */
export function googleUrl(v: string): URL | null {
  try {
    const m = /https:\/\/[^\s<>"']+/i.exec(v.trim()) ?? /^(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.page|share\.google|(?:www\.|maps\.)?google\.)[^\s]+/i.exec(v.trim());
    const u = new URL(m ? (m[0].startsWith("https") ? m[0] : `https://${m[0]}`) : v.trim());
    const h = u.hostname.toLowerCase();
    if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    if (h === "goo.gl") return u.pathname.startsWith("/maps") ? u : null;
    return GOOGLE.test(h) || SHORT.has(h) || h === "consent.google.com" ? u : null;
  } catch { return null; }
}
export const isShort = (u: URL) => SHORT.has(u.hostname.toLowerCase());
const plain = (s: string) => { try { return decodeURIComponent(s.replace(/\+/g, " ")); } catch { return ""; } };

export function readLink(u: URL): Spot | null {
  if (u.hostname === "consent.google.com") { const c = googleUrl(u.searchParams.get("continue") || ""); return c && c.hostname !== "consent.google.com" ? readLink(c) : null; }
  const q = u.searchParams, full = `${u.pathname}${u.search}`;
  const place = [q.get("query_place_id"), q.get("place_id"), q.get("placeid"), /place_id:([\w-]{20,})/.exec(q.get("q") || "")?.[1], /!19s(ChIJ[\w-]{10,})/.exec(full)?.[1]].find((x) => x && /^[\w-]{20,300}$/.test(x)) || "";
  const hex = /(?:!1s|ftid=)0x[0-9a-f]+(?::|%3a)0x([0-9a-f]{6,16})/i.exec(full)?.[1];
  const cid = hex ? BigInt(`0x${hex}`).toString() : /^\d{5,20}$/.test(q.get("cid") || "") ? q.get("cid")! : "";
  const ll = /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/.exec(full) ?? /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/.exec(full) ?? /^(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)$/.exec(q.get("ll") || q.get("q") || q.get("query") || "");
  const said = plain(/\/maps\/place\/([^/@]+)/.exec(u.pathname)?.[1] || "") || (q.get("query") || q.get("q") || "").replace(/^place_id:.*/, "");
  const name = /^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(said) ? "" : said.replace(/\s+/g, " ").trim().slice(0, 200);
  return place || cid || name ? { name, at: ll ? { lat: Number(ll[1]), lng: Number(ll[2]) } : null, cid, place } : null;
}

export type Period = { open?: { day?: number; hour?: number; minute?: number }; close?: { day?: number; hour?: number; minute?: number } };
const hm = (h = 0, m = 0) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
/** Google's opening periods as our week. A place that never closes, or a night that runs past midnight, ends at 23:59 that day. */
export function weekFrom(periods: Period[] | undefined): [string, string][][] | null {
  if (!periods?.length) return null;
  const out: [string, string][][] = [[], [], [], [], [], [], []];
  if (periods.length === 1 && periods[0].open && !periods[0].close) return out.map(() => [["00:00", "23:59"]]);
  for (const p of periods) { const d = p.open?.day; if (d === undefined || d < 0 || d > 6) continue; const a = hm(p.open?.hour, p.open?.minute), same = p.close?.day === d, b = same ? hm(p.close?.hour, p.close?.minute) : "23:59"; if (a < b) out[d].push([a, b]); }
  return out.map((x) => x.sort((a, b) => a[0].localeCompare(b[0])).slice(0, 3));
}
