import { cleanSite, slots, tri, words } from "./rules.ts";
import type { Batch, Offer, Rate, Site, Slot } from "./types.ts";

// The AI writes sentences and translations. Facts (prices, degrees, registration numbers) may only come from the clinic.
// These checks compare every such fact with the clinic's own words and drop what isn't there.

export const western = (s: string) => s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
const squash = (s: string) => western(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
/** Every whole number the clinic wrote, with "1,500", "1.5k" and "2 lakh" understood. */
export function numbersIn(text: string) {
  const out = new Set<number>(), t = western(text).toLowerCase();
  for (const m of t.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(k\b|thousand|hazaar|hazar|lakh|lac|हज़ार|हजार|लाख)?/g)) {
    const n = Number(m[1].replace(/,/g, ""));
    if (!Number.isFinite(n)) continue;
    out.add(Math.round(n));
    if (m[2]) out.add(Math.round(n * (/lakh|lac|लाख/.test(m[2]) ? 100000 : 1000)));
  }
  return out;
}
export const said = (fact: string, source: string) => { const f = squash(fact); return f.length > 1 && squash(source).includes(f); };
/** Keeps the parts of "MBBS, MD (Paediatrics)" that the clinic wrote. */
export const saidParts = (list: string, source: string) => (said(list, source) ? list : list.split(/[,;]+/).map((x) => x.trim()).filter((x) => x && said(x, source)).join(", "));

export function guardRate(r: Rate, source: string, fromPhoto: boolean): Rate {
  if (r.price === null) return r;
  if (numbersIn(source).has(r.price)) return r;
  // Read from a photo: kept, but a person has to compare it with the board. From nowhere: dropped.
  return fromPhoto ? { ...r, check: true } : { ...r, price: null, check: false };
}

export function guardBatch(b: Batch, source: string, fromPhoto: boolean): Batch {
  if (b.fee === null || numbersIn(source).has(b.fee)) return b;
  return fromPhoto ? { ...b, check: true } : { ...b, fee: null, check: false };
}
/** An offer stays only when the owner spoke of one, and with no number that they didn't write. */
export const guardOffers = (l: Offer[], source: string) => (/offer|discount|\boff\b|free|complimentary|सवलत|ऑफर|ऑफ़र|मोफत|मुफ़्त|मुफ्त|छूट/i.test(source) ? l.filter((o) => { const has = numbersIn(source); return [...numbersIn(o.text.en)].every((n) => has.has(n) || new Date(o.till).getUTCDate() === n); }) : []);
/** Each price on the scale has to be the owner's own too. With fewer than two left there is no scale for this item. */
export function guardSizes(r: Rate, source: string, fromPhoto: boolean): Rate {
  if (!r.at) return r;
  const has = numbersIn(source), at = r.at.map((n) => (n === null || has.has(n) || fromPhoto ? n : null)), { at: _a, ...x } = r;
  return at.filter((n) => n !== null).length > 1 ? { ...r, at, ...(at.some((n) => n !== null && !has.has(n)) ? { check: true } : {}) } : x;
}
/** Days before the big day, only when the owner gave them: "10 days before", "2 weeks before", "a month before", "the day before". */
export function guardPlan(p: Site["plan"], source: string): Site["plan"] {
  const n = numbersIn(source), t = western(source).toLowerCase(), wk = /week|आठवड|हफ़?्त|सप्ताह/.test(t), mo = /month|महिन|महीन/.test(t);
  const ok = (d: number) => d === 0 || n.has(d) || (d === 1 && /day before|आदल्या|एक दिन पहले|previous day/.test(t)) || (wk && d % 7 === 0 && (n.has(d / 7) || d === 7)) || (mo && d % 30 === 0 && (n.has(d / 30) || d === 30));
  const steps = p.steps.filter((s) => ok(s.before));
  return steps.filter((s) => s.before > 0).length ? { ...p, steps } : { ...p, steps: [] };
}
/** A way that leads to nothing on the page, and has nothing to say, isn't shown. */
export function tidyFinder(f: Site["finder"], s: Site): Site["finder"] {
  const ids = new Set([...s.rates, ...s.services, ...s.batches].map((x) => x.id)), ways = f.ways.map((w) => ({ ...w, picks: w.picks.filter((x) => ids.has(x)) })).filter((w) => w.picks.length || w.note.en || w.note.mr);
  return { ...f, ways: ways.length > 1 ? ways : [] };
}
const guardMins = (r: Rate, source: string): Rate => { if (!r.mins) return r; const n = numbersIn(source), ok = n.has(r.mins) || (r.mins % 60 === 0 && n.has(r.mins / 60)) || (r.mins > 60 && r.mins % 60 > 0 && n.has(Math.floor(r.mins / 60))); if (ok) return r; const { mins: _m, ...x } = r; return x; };

export type AiHours = { days: number[]; open: string; close: string }[];
export function hoursFrom(list: unknown): Slot[][] {
  const out: Slot[][] = [[], [], [], [], [], [], []];
  for (const h of Array.isArray(list) ? (list as AiHours) : []) for (const d of Array.isArray(h?.days) ? h.days : []) if (d >= 0 && d <= 6) out[d].push([h.open, h.close]);
  return out.map(slots);
}

/** The words from `values` that a list or a line of text holds, in the order of `values`. */
export const keysIn = <T extends string>(v: unknown, values: readonly T[]): T[] => { const l = Array.isArray(v) ? v.map(String) : String(v ?? "").split(/[^A-Za-z]+/); return values.filter((x) => l.includes(x)); };

/** `more` holds words from a photo or the clinic's old website: good enough for a degree, but a price from there still waits for a tick.
    Turns the AI's answer (whole, or still being written) into a site, on top of what the clinic already gave. */
export function siteFrom(v: Record<string, unknown>, before: Site, source: string, unsure: boolean, more = ""): Site {
  const s = cleanSite({ ...before, ...v, hours: v.hours ? hoursFrom(v.hours) : before.hours, phone: before.phone, whatsapp: before.whatsapp, map: before.map, photo: before.photo, clinicReg: before.clinicReg, trade: before.trade, praise: before.praise, fssai: before.fssai || (/(?:^|\D)((?:\d[ -]?){13}\d)(?!\d)/.exec(western(source))?.[1] ?? "").replace(/\D/g, ""), notice: before.notice, ask: before.ask, ratesOn: before.ratesOn });
  if (before.name.en) s.name = { ...s.name, en: before.name.en };
  s.rates = s.rates.map((r) => guardRate(unsure ? r : guardMins(r, source), source, unsure));
  s.rates = s.rates.map((r) => guardSizes(r, source, unsure));
  s.batches = s.batches.map((b) => guardBatch(b, source, unsure));
  s.plan = guardPlan(s.plan, source); s.finder = tidyFinder(s.finder, s);
  s.offers = v.offers ? guardOffers(s.offers, source) : before.offers;
  const all = `${source} ${more}`;
  s.doctors = s.doctors.map((d) => ({ ...d, quals: saidParts(d.quals, all), reg: said(d.reg, all) ? d.reg : "", council: d.council && said(d.council, all) ? d.council : "" }));
  return s;
}
export { tri, words };
