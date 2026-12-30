import { FAMILIES } from "../rich/colours.ts";
import { IDEAS } from "../rich/ideas.ts";
import { LIGHTS, PLACES } from "../rich/kit.ts";
import { ROOMS } from "../rich/idea-house.ts";
import { clockText } from "./say.ts";
import { guardPlan, guardSizes, keysIn, numbersIn, ownRows, tidyFinder } from "./facts.ts";
import { LETTER } from "./looks.ts";
import { apartFrom, castsOf, cleanRich, framesOf, IDEAS_FOR } from "./rich.ts";
import { claimIn, cleanSite, words } from "./rules.ts";
import { TRADE } from "./trades.ts";
import { LETTERS, MOTIONS, SECTIONS, type Head, type HeadId, type LetterId, type Rate, type Rich, type Site, type TradeId, type Tri } from "./types.ts";

// The second step of a build. The first one has put the owner's facts in place. This one gives the page its own idea:
// which drawing, where, in what light and colours, what its headings say, and what its tools ask.
// The AI picks from lists by name. It never writes markup, so whatever it answers, the page that comes out is whole.

type Schema = Record<string, unknown>;
const obj = (properties: Record<string, Schema>): Schema => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const list = (items: Schema, description: string): Schema => ({ type: "array", items, description });
const text = (description?: string): Schema => ({ type: "string", ...(description ? { description } : {}) });
const three = (description: string): Schema => ({ ...obj({ en: text(), mr: text(), hi: text() }), description });

const PLACE_LINE: Record<Rich["place"], string> = { sea: "the bay, sails and a city across the water", hills: "Sahyadri hills and palms", lane: "an old lane of balconied houses", towers: "a new city of towers", train: "a local train going by", market: "a street market with awnings", farm: "fields, a well and a tractor", garden: "a garden with trees and a gate" };
const LIGHT_LINE: Record<Rich["light"], string> = { dawn: "early morning", day: "broad daylight", dusk: "evening sky, lamps coming on", night: "night, only for a place that works at night" };
const headsFor = (t: TradeId) => TRADE[t].sections.filter((x) => !["offers", "photos", "praise"].includes(x));

const cache = new Map<TradeId, Schema>();
export function designSchema(t: TradeId): Schema {
  const had = cache.get(t); if (had) return had;
  const rooms = IDEAS_FOR[t].includes("house"), made = obj({
    look: obj({
      idea: text(`One of: ${IDEAS_FOR[t].join(", ")}`), cast: text("One of the casts listed for that idea"), place: text(`One of: ${PLACES.join(", ")}`), light: text(`One of: ${LIGHTS.join(", ")}`), family: text(`One of: ${Object.keys(FAMILIES).join(", ")}`),
      frame: text("Where the drawing stands: right, left or middle"), shape: text("Corners and buttons. round: soft and friendly. leaf: one sharp corner, crafted. square: crisp and strict. arch: arches, old houses and temples"), dress: text("fields: every section on its own bright colour. paper: mostly white, calm. bold: starts dark, strong contrasts"),
      letters: text(`Lettering of the headings, one of: ${LETTERS.filter(Boolean).map((x) => `${x} (${LETTER[x as Exclude<LetterId, "">].name})`).join(", ")}. Empty for the one that goes with the colours`), motion: text(`One of: ${MOTIONS.join(", ")}. lively unless the owner asked otherwise`),
    }),
    why: text("One plain sentence to the owner, in the language of their own words: what is drawn on their page and what in their words led to it"),
    tagline: three("The headline over the drawing, 3 to 7 words, under 42 letters in English: one or two places at most, never a list of areas. Empty in all three to keep the present one"),
    order: text(`The sections in the order this business needs, all of them, with commas between: ${TRADE[t].sections.join(", ")}. What people come for goes first, find last`),
    heads: list(obj({ part: text(`One of: ${headsFor(t).join(", ")}`), h: three("The heading, 2 to 8 words"), p: three("A line under it, under 22 words, only if it tells people something they need for that part. Else empty in all three") }), "A heading for each part that this site has something in"),
    finder: obj({ ask: three("The question, under 8 words"), ways: list(obj({ text: three("An answer someone would give about themselves, 2 to 7 words"), note: three("What the owner would say to that person, one plain sentence, under 20 words, only from the owner's words or common sense about coming here"), picks: { type: "array", items: { type: "string" }, description: "ids from <site> that fit, 1 to 4" }, ...(rooms ? { room: text(`Only for the idea house: the room it happens in, one of ${ROOMS.join(", ")}. Else empty`) } : {}) }), "3 to 5 different kinds of people or needs, together leading to the things most asked for. Empty if the site has fewer than 4 things to choose from") }),
    ...(TRADE[t].sections.includes("plan") ? { plan: obj({ title: three("A heading, 3 to 9 words"), what: three("What the date is, 2 to 5 words, for example Date of the wedding"), steps: list(obj({ before: { type: "integer", description: "Days before that date" }, text: three("What to do then, under 10 words") }), "Earliest first") }) } : {}),
    ...(t !== "clinic" ? { sizes: obj({ ask: three("The question, for example How long is your hair?"), steps: list(three("One step, 1 to 4 words"), "2 to 5 steps, smallest first"), prices: list(obj({ id: text("id of the item in rates"), at: { type: "array", items: { type: ["integer", "null"] }, description: "Its price at each step, in the same order. null where the owner gave none" } }), "One entry for each item whose price changes with the step") }) } : {}),
  });
  cache.set(t, made); return made;
}

const line = (r: Rich) => `${r.idea} (${r.cast}), ${r.place}, ${r.light}, ${r.family}, ${r.frame}`;
/** What the AI is told about the drawings there are, and which looks others of the same kind already have. */
export function designGuide(t: TradeId, taken: Rich[], now: Rich | null, change = ""): string {
  const clinic = t === "clinic";
  return `You are now the designer of this page. The facts are already in <site>. The page opens with a large moving drawing, and one idea runs from it through the whole page: small pieces of it stand beside every item and its thread ties the sections together. You choose that idea and its setting, and write headings and tools that belong to it.

Ideas for this kind of place, with the casts each can have:
${IDEAS_FOR[t].map((i) => `- ${i}: ${IDEAS[i].line} Casts: ${castsOf(t, i).map((c) => `${c} = ${IDEAS[i].casts[c]}`).join("; ")}. Stands: ${framesOf(i).join(", ")}`).join("\n")}
Places: ${PLACES.map((p) => `${p} = ${PLACE_LINE[p]}`).join("; ")}
Light: ${LIGHTS.map((p) => `${p} = ${LIGHT_LINE[p]}`).join("; ")}
Colour families: ${Object.entries(FAMILIES).map(([k, f]) => `${k} = ${f.mood}`).join("; ")}

How to choose. Read the owner's words for what only they have: the street, what they are known for, when they are busiest, who walks in. Let the place in the drawing be like their area, and the light be the hour when their people come. Choose colours for the mood they describe, not the first ones on the list.${taken.length ? ` Others of this kind already look like this, so yours must differ in the idea or in the colours, and best in both: ${taken.slice(0, 14).map(line).join(" | ")}.` : ""}

Headings and the headline. Say something true of this place that helps the visitor use the part below, in words the owner could say across the counter. At most two of them may play on the drawing, the rest are plain. Never repeat the name of the section when you can say what is in it. No slogans, no exclamation marks, no questions except in the finder, no rhymes, and never a number that isn't in <site> or the owner's words.

Tools.${clinic ? ` The finder sorts people by why they come (first visit, a return visit, a vaccine, a dressing, someone who can't travel), never by illness or symptom, and gives no advice about health. Its notes are about papers to bring, days and how it works.` : ` The finder sorts people by their situation ("ten minutes before work", "a friend's wedding"), not by product names.`}${TRADE[t].sections.includes("plan") ? " The plan counts back from a day like a wedding, an exam or a party. Fill it only if the owner said what has to be done how many days before; otherwise leave its texts empty and its steps an empty list." : ""}${clinic ? "" : " sizes is for prices that change with length, size, age or area. Fill it only if the owner gave more than one price for the same thing; otherwise leave it empty."}

Everything visitors read is in English, Marathi and Hindi.${now ? `\n\nThe page now looks like this: ${JSON.stringify(now)}. Keep whatever the request doesn't mention exactly as it is, headings and tools included, and answer with the whole design.` : ""}${change ? `\n\nThe owner asks: ${change}` : ""}`;
}
/** The part of a site the designer has to see: what there is, by id, with no phone number, address or registration. */
export const siteFor = (s: Site) => ({ name: s.name.en, kind: s.kind.en, tagline: s.tagline, intro: s.intro.en, landmark: s.landmark.en, hours: s.hours, services: s.services.map((x) => ({ id: x.id, title: x.title.en, line: x.line.en })), rates: s.rates.map((x) => ({ id: x.id, name: x.name.en, price: x.price, ...(x.mins ? { mins: x.mins } : {}), ...(x.group?.en ? { group: x.group.en } : {}), ...(x.at ? { at: x.at } : {}) })), batches: s.batches.map((x) => ({ id: x.id, name: x.name.en, who: x.who.en, days: x.days, from: x.from, fee: x.fee })), areas: s.areas.map((x) => x.name.en), people: s.doctors.map((x) => x.role.en), good: s.good, order: s.order, ...(s.rich ? { heads: s.heads, finder: s.finder, plan: s.plan, sizes: s.sizes } : {}) });

const o = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {}), a = (v: unknown) => (Array.isArray(v) ? v.map(o) : []);
/** Puts the AI's design on the site. Every word is held against the same rules as the rest, every number against what the owner said. */
export function applyDesign(out: Record<string, unknown>, s: Site, source: string, taken: Rich[], o1: { unsure?: boolean; seed?: number; keepLook?: boolean } = {}): { site: Site; why: string } {
  const look = o(out.look), sizes = o(out.sizes), have = numbersIn(`${source} ${JSON.stringify([s.rates.map((r) => [r.price, r.mins, r.at]), s.batches.map((b) => [b.fee, b.from, b.to]), s.hours, s.intro, s.landmark, s.address, s.tagline, s.services, s.batches.map((b) => [b.name, b.who]), s.doctors.length, s.faq, [...s.hours.flat(2), ...s.batches.flatMap((b) => [b.from, b.to])].filter(Boolean).map((x) => clockText(x, "en"))])}`);
  const fine = (v: unknown) => { const t = o(v) as Partial<Tri>, all = [t.en, t.mr, t.hi].map((x) => String(x ?? "")); return Boolean(all[0].trim()) && !all.some((x) => claimIn(x, s.trade)) && [...numbersIn(all[0])].every((n) => have.has(n)); }, none = { en: "", mr: "", hi: "" }, keep = (v: unknown) => (fine(v) ? v : none);
  const steps = (Array.isArray(sizes.steps) ? sizes.steps : []).slice(0, 5), at = new Map(a(sizes.prices).map((p) => [String(p.id), Array.isArray(p.at) ? p.at : []]));
  const priced = ownRows(steps.length > 1 ? s.rates.map((r) => { const l = at.get(r.id); return l?.length === steps.length ? guardSizes({ ...r, at: l.map((n) => (Number.isInteger(n) && (n as number) > 0 ? (n as number) : null)) }, source, Boolean(o1.unsure)) : r; }) : s.rates.map((r): Rate => { const { at: _at, ...x } = r; void _at; return x; }), steps.map((x) => o(x) as unknown as Tri)), scaled = priced.some((r) => r.at);
  const ways = a(o(out.finder).ways).filter((w) => fine(w.text)).map((w) => ({ ...w, id: s.finder.ways.find((x) => x.text.en === o(w.text).en)?.id ?? "", note: keep(w.note) })), plan = o(out.plan), idea = String(look.idea ?? "");
  let r = cleanRich({ ...look, seed: o1.seed ?? s.rich?.seed ?? 7 }, s.trade)!;
  if (!o1.keepLook) r = apartFrom(r, taken, s.trade);
  const order = keysInOrder(out.order), n = cleanSite({
    ...s, rich: r, rates: priced, letters: (LETTERS as readonly string[]).includes(String(look.letters)) ? look.letters : "", motion: keysIn(look.motion, MOTIONS)[0] ?? s.motion, tagline: fine(out.tagline) ? out.tagline : s.tagline,
    order: order.length > 3 ? [...order.filter((x) => x !== "find"), ...s.order.filter((x) => x !== "find" && !order.includes(x)), "find"] : s.order,
    heads: Object.fromEntries(a(out.heads).filter((h) => (SECTIONS as readonly string[]).includes(String(h.part)) && fine(h.h)).map((h): [string, unknown] => [String(h.part), { h: h.h, p: keep(h.p) }])) as Partial<Record<HeadId, Head>>,
    finder: { ask: keep(o(out.finder).ask), ways: r.idea === "house" && idea === "house" ? ways : ways.map((w) => ({ ...w, room: "" })) },
    plan: { title: keep(plan.title), what: keep(plan.what), steps: a(plan.steps).filter((x) => fine(x.text)).map((x) => ({ ...x, id: "" })) }, sizes: scaled ? { ask: keep(sizes.ask), steps } : { ask: none, steps: [] },
  });
  n.plan = guardPlan(n.plan, source); n.finder = tidyFinder(n.finder, n);
  return { site: n, why: words(out.why, 240) };
}
const keysInOrder = (v: unknown) => String(v ?? "").split(/[^a-z]+/).filter((x, i, l): x is Site["order"][number] => (SECTIONS as readonly string[]).includes(x) && l.indexOf(x) === i);
