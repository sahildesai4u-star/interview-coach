import { claimIn, cleanSite, slots, tri, words } from "./rules.ts";
import type { Batch, HeadId, Offer, Rate, Site, Slot, Tri } from "./types.ts";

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
  // Nought means free, and only the owner can say that.
  if (r.price === 0) return /\bfree\b|no charge|complimentary|मोफत|विनामूल्य|मुफ़्त|मुफ्त|निःशुल्क|फुकट/i.test(source) ? r : { ...r, price: null };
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
/** A size with a row of its own keeps its own price: the scale never moves a row that already names one of its steps, or that shares its name with another row. */
export function ownRows(l: Rate[], steps: Tri[]): Rate[] {
  const low = (x?: Tri) => (x?.en ?? "").trim().toLowerCase(), said = steps.map(low).filter(Boolean);
  return l.map((r) => { if (!r.at) return r; const own = low(r.line), named = said.some((x) => own === x || ` ${low(r.name)} ${own} `.replace(/[,()]/g, " ").includes(` ${x} `)); if (!named && !l.some((x) => x !== r && low(x.name) === low(r.name))) return r; const { at: _a, ...x } = r; return x; });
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
  s.rates = ownRows(s.rates.map((r) => guardSizes(r, source, unsure)), s.sizes.steps);
  s.batches = s.batches.map((b) => guardBatch(b, source, unsure));
  s.plan = guardPlan(s.plan, source); s.finder = tidyFinder(s.finder, s);
  s.offers = v.offers ? guardOffers(s.offers, source) : before.offers;
  const all = `${source} ${more}`;
  s.doctors = s.doctors.map((d) => ({ ...d, quals: saidParts(d.quals, all), reg: said(d.reg, all) ? d.reg : "", council: d.council && said(d.council, all) && !said(d.council, d.reg) ? d.council : "" }));
  return s;
}
export { tri, words };

/** Some facts are too easily guessed from a name or a batch, so they need the owner's own words. "Ladies batch" doesn't make a place women-only, and a name never tells who is a woman. */
const NEEDS: Record<string, RegExp> = {
  womenonly: /\b(only|exclusively|just)\s+(for\s+)?(women|ladies|girls|females?)\b|\b(women|ladies|girls|female)('s|s)?\s*[- ]?(only|gym|salon|parlou?r|studio|fitness|hostel|tailor\w*|boutique|cent(er|re))\b|(फक्त|केवळ|सिर्फ़?|केवल)\s*(महिला|स्त्रिया|लेडीज|मुलीं)|(महिला|लेडीज़?|स्त्रियां)\S*\s*(साठीच|के लिए ही|ओनली|जिम|सलून|पार्लर)/i,
  womenstaff: /\b(women|woman|ladies|lady|female)('s|s)?\s+(staff|trainers?|coach(es)?|therapists?|stylists?|beauticians?|teachers?|instructors?|helpers?|team|workers?|barbers?)\b|(महिला|लेडीज़?|स्त्री)\s*(कर्मचारी|स्टाफ़?|ट्रेनर|कोच|शिक्षिका|टीचर)/i,
  ladydoctor: /\b(women|woman|ladies|lady|female)\s+(doctors?|gyna?ecologists?|physicians?|dentists?)\b|(महिला|लेडी|स्त्री)\s*(डॉक्टर|डाक्टर)/i,
  warranty: /guarant|warrant|हमी|गॅरंटी|गारंटी|वॉरंटी|वारंटी/i,
};
export const goodSaid = <T extends string>(good: T[], source: string, had: readonly string[] = []): T[] => good.filter((k) => had.includes(k) || !NEEDS[k] || NEEDS[k].test(source));
/** The owner says the whole kitchen is vegetarian or eggless, and nothing in their words says otherwise. */
export const allVeg = (source: string) => /\b(all|everything|only|pure|100 ?%|full(y)?|completely|entirely|sab|sagla)\b[\w ,]{0,24}\b(veg|vegetarian|eggless)\b|(शुद्ध|पूर्ण|सगळ\S*|सब|सर्व|पूरी)[^।.\n]{0,24}(शाकाहारी|व्हेज|वेज|बिना अंडे|अंड्याशिवाय|एगलेस)/i.test(source) && !/non[- ]?veg|chicken|mutton|\bfish|prawn|\bmeat|kheema|\begg(s)?\b(?!less)|omelet|चिकन|मटण|मटन|मासे|मछली|अंडा भुर्जी|ऑम्लेट/i.test(source);

/** After a fact has changed, the headings and notes that still said the old thing. Only ones that are there already, and no number that nobody gave. */
export function putRight(s: Site, heads: Record<string, unknown>[], ways: Record<string, unknown>[], ask: string) {
  const have = numbersIn(`${ask} ${JSON.stringify([s.rates.map((r) => [r.price, r.mins]), s.batches.map((b) => [b.fee, b.from, b.to]), s.hours.flat().flat().map((t) => [t, `${+t.slice(0, 2) % 12 || 12}:${t.slice(3)}`]), s.intro, s.tagline, s.address, s.landmark, s.offers, s.heads, s.finder, s.doctors.length])}`);
  const fine = (v: unknown, max: number) => { const t = tri(v, max); return t.en && ![t.en, t.mr, t.hi].some((x) => claimIn(x, s.trade)) && [...numbersIn(t.en)].every((n) => have.has(n)) ? t : null; };
  for (const h of heads) { const k = String(h.part) as HeadId, now = s.heads[k], t = now && fine(h.h, 70); if (now && t) s.heads[k] = { h: t, p: fine(h.p, 180) ?? (now.p.en && !String((h.p as { en?: string } | null)?.en ?? "").trim() ? { en: "", mr: "", hi: "" } : now.p) }; }
  for (const w of ways) { const x = s.finder.ways.find((y) => y.id === String(w.id)), t = x && fine(w.note, 200); if (x && t) x.note = t; }
}
