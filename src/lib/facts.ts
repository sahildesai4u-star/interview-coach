import { cleanSite, slots, tri, words } from "./rules.ts";
import type { Rate, Site, Slot } from "./types.ts";

// The AI writes sentences and translations. Facts (prices, degrees, registration numbers) may only come from the clinic.
// These checks compare every such fact with the clinic's own words and drop what isn't there.

const western = (s: string) => s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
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
  const s = cleanSite({ ...before, ...v, hours: v.hours ? hoursFrom(v.hours) : before.hours, phone: before.phone, whatsapp: before.whatsapp, map: before.map, photo: before.photo, clinicReg: before.clinicReg, notice: before.notice, ask: before.ask, ratesOn: before.ratesOn });
  if (before.name.en) s.name = { ...s.name, en: before.name.en };
  s.rates = s.rates.map((r) => guardRate(r, source, unsure));
  const all = `${source} ${more}`;
  s.doctors = s.doctors.map((d) => ({ ...d, quals: saidParts(d.quals, all), reg: said(d.reg, all) ? d.reg : "", council: d.council && said(d.council, all) ? d.council : "" }));
  return s;
}
export { tri, words };
