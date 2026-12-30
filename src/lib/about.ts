import { TRADE } from "./trades.ts";
import { LANGS, type Lang, type Site, type Tri } from "./types.ts";

// What a request is for, put together from the site's own words. A visitor picks, and never types, so nothing private or rude can get in.
// A clinic's request never says what it is for.
export type Picked = { picks: string[]; people?: number; area?: string; batch?: string };
const inAll = (f: (l: Lang) => string): Tri => Object.fromEntries(LANGS.map((l) => [l, f(l).slice(0, 160)])) as Tri;
export function aboutOf(s: Site, p: Picked): Tri | null {
  if (s.trade === "clinic") return null;
  const asks = TRADE[s.trade].asks, of = (t: Tri, l: Lang) => t[l] || t.en || t.mr || t.hi;
  if (asks === "batch") { const b = s.batches.find((x) => x.id === p.batch); return b ? inAll((l) => of(b.name, l)) : null; }
  if (asks === "table") { const n = Math.min(20, Math.max(1, Math.round(p.people || 2))); return { en: `Table for ${n}`, mr: `${n} जणांसाठी टेबल`, hi: `${n} लोगों के लिए टेबल` }; }
  const items = [...s.rates.filter((r) => !r.out && p.picks.includes(r.id)).map((r) => r.name), ...s.services.filter((x) => p.picks.includes(x.id)).map((x) => x.title)].slice(0, 8), area = s.areas.find((x) => x.id === p.area);
  if (!items.length && !area) return null;
  return inAll((l) => [items.map((x) => of(x, l)).join(", "), area && of(area.name, l)].filter(Boolean).join(", "));
}
/** The picks of a menu, added up. "from" when any price is a starting price or missing. */
export const priceAt = (r: Site["rates"][number], step: number) => (r.at ? r.at[step] ?? null : r.price);
export function sum(s: Site, bag: Record<string, number>, step = 0) {
  const l = s.rates.filter((r) => bag[r.id] && !r.out);
  return { n: l.reduce((a, r) => a + bag[r.id], 0), inr: l.reduce((a, r) => a + (priceAt(r, step) ?? 0) * bag[r.id], 0), mins: l.reduce((a, r) => a + (r.mins ?? 0) * bag[r.id], 0), from: l.some((r) => r.from || priceAt(r, step) === null), items: l };
}
