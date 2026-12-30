import { clockText, dateText, dayName } from "./say.ts";
import { GOOD_NAME, LETTER, PAINT, PAY_NAME, SPOKEN_NAME } from "./looks.ts";
import { WORLD } from "./worlds.ts";
import { FAMILIES } from "../rich/colours.ts";
import { IDEAS } from "../rich/ideas.ts";
import { partName } from "./parts.ts";
import type { HeadId, SectionId, Site, Slot, Tri } from "./types.ts";
export type Change = { what: string; was: string; now: string };
const t = (x?: Tri) => (x ? [x.en, x.mr, x.hi].filter(Boolean).join(" / ") : "");
const h = (s: Slot[]) => s.map(([a, b]) => `${clockText(a, "en")} to ${clockText(b, "en")}`).join(", ") || "Closed";
/** What changed between the site patients see and the one waiting for approval, in words. */
const OWN = "The design's own", PLAIN: Record<string, string> = { lively: "Lively", calm: "Calm", still: "Still", side: "Side by side", middle: "Words on top", photo: "Your photo", ask: "Ask for a time", call: "Call", whatsapp: "WhatsApp" };
/** Choices are shown by the names the builder uses, never by the short words they are stored as. */
function inWords(k: string, s: Site): string {
  const v = String(s[k as keyof Site] ?? "");
  return k === "world" ? WORLD[s.world].name : k === "paint" ? (s.paint ? PAINT[s.paint].name : OWN) : k === "letters" ? (s.letters ? LETTER[s.letters].name : OWN) : ["motion", "opening", "first"].includes(k) ? (PLAIN[v] ?? v) : v;
}
export function changes(a: Site, b: Site): Change[] {
  const out: Change[] = [], add = (what: string, was: string, now: string) => { if (was !== now) out.push({ what, was, now }); };
  for (const [k, n] of [["name", "Name"], ["kind", "Kind of business"], ["tagline", "Headline"], ["intro", "Introduction"], ["address", "Address"], ["landmark", "Landmark"], ["notice", "Notice"]] as const) add(n, t(a[k]), t(b[k]));
  for (const [k, n] of [["phone", "Phone"], ["whatsapp", "WhatsApp"], ["map", "Map link"], ["clinicReg", "Clinic registration"], ["fssai", "FSSAI number"], ["reviews", "Link to reviews"], ["world", "Design"], ["paint", "Colours"], ["letters", "Lettering"], ["corners", "Corners"], ["motion", "Movement"], ["opening", "Opening"], ["first", "First button"]] as const) add(n, inWords(k, a), inWords(k, b));
  add("Time of day", a.tone ? "Evening" : "Day", b.tone ? "Evening" : "Day");
  add("Photo", a.photo ? "One photo" : "None", b.photo ? (b.photo === a.photo ? "One photo" : "A new photo") : "None");
  add("Logo", a.logo ? "One logo" : "None", b.logo ? (b.logo === a.logo ? "One logo" : "A new logo") : "None");
  add("Day and evening by the clock", a.clock ? "On" : "Off", b.clock ? "On" : "Off");
  add("Languages", a.langs.join(", "), b.langs.join(", "));
  const parts = (l: readonly SectionId[]) => l.map((x) => partName(b.trade, x)).join(", "); add("Order of the page", parts(a.order), parts(b.order)); add("Parts not shown", parts(a.hidden) || "None", parts(b.hidden) || "None");
  add("Good to know", a.good.map((x) => GOOD_NAME[x].en).join(", "), b.good.map((x) => GOOD_NAME[x].en).join(", ")); add("Ways to pay", a.pays.map((x) => PAY_NAME[x].en).join(", "), b.pays.map((x) => PAY_NAME[x].en).join(", ")); add("Languages spoken", a.spoken.map((x) => SPOKEN_NAME[x].en).join(", "), b.spoken.map((x) => SPOKEN_NAME[x].en).join(", "));
  for (const k of ["instagram", "facebook", "youtube"] as const) add(`${k[0].toUpperCase()}${k.slice(1)} link`, a.links[k], b.links[k]);
  const pair = <T extends { id: string }>(x: T[], y: T[], n: string, f: (v: T) => string) => { for (const id of new Set([...x, ...y].map((v) => v.id))) { const p = x.find((v) => v.id === id), q = y.find((v) => v.id === id); add(n, p ? f(p) : "", q ? f(q) : ""); } };
  pair(a.services, b.services, "Service", (s) => `${t(s.title)}. ${t(s.line)}`);
  pair(a.doctors, b.doctors, b.trade === "clinic" ? "Doctor" : "Person", (d) => [t(d.name), t(d.role), d.quals, d.reg, d.council, d.photo && `photo ${d.photo.slice(0, 4)}`].filter(Boolean).join(", "));
  pair(a.photos, b.photos, "Photo in the gallery", (x) => `${t(x.caption) || "No words"} (picture ${x.file.slice(0, 4)})`);
  pair(a.faq, b.faq, "Question", (x) => `${t(x.q)} ${t(x.a)}`);
  pair(a.rates, b.rates, b.trade === "clinic" ? "Rate" : "Item", (r) => `${t(r.name)}: ${r.price === null ? "no price" : `${r.from ? "from " : ""}₹${r.price}`}${[r.line && t(r.line), r.group && t(r.group), r.mins && `${r.mins} minutes`, r.mark && { veg: "veg", egg: "egg", nonveg: "non-veg" }[r.mark], r.photo && `photo ${r.photo.slice(0, 4)}`, r.out && "sold out", r.at && `by size ${r.at.map((n) => (n === null ? "none" : `₹${n}`)).join(" ")}`].filter(Boolean).map((x) => `, ${x}`).join("")}`);
  pair(a.batches, b.batches, "Batch", (x) => `${t(x.name)}${t(x.who) && `, ${t(x.who)}`}, ${x.days.map((d) => dayName(d, "en", true)).join(" ")}, ${x.from ? clockText(x.from, "en") : "?"} to ${x.to ? clockText(x.to, "en") : "?"}, ${x.fee === null ? "no fee" : `₹${x.fee} per ${x.per}`}${x.full ? ", full" : ""}`);
  pair(a.offers, b.offers, "Offer", (x) => `${t(x.text)}, until ${x.till ? dateText(x.till, "en") : "no date"}`);
  pair(a.praise, b.praise, "Customer’s words", (x) => `“${x.text}” ${x.by}${x.when && `, ${x.when}`}${x.ok ? "" : " (not confirmed)"}`);
  pair(a.areas, b.areas, "Area", (x) => t(x.name));
  const R = (r: Site["rich"]) => (r ? [IDEAS[r.idea].name, r.cast, r.place, r.light, FAMILIES[r.family].name, r.frame, r.shape, r.dress].join(", ") : "");
  add("How the page is drawn", R(a.rich), R(b.rich));
  add("The question that changes prices", [t(a.sizes.ask), ...a.sizes.steps.map(t)].filter(Boolean).join("; "), [t(b.sizes.ask), ...b.sizes.steps.map(t)].filter(Boolean).join("; "));
  add("Question to visitors", t(a.finder.ask), t(b.finder.ask)); pair(a.finder.ways, b.finder.ways, "Answer to pick", (x) => [t(x.text), t(x.note)].filter(Boolean).join(": "));
  add("Plan before a date", t(a.plan.title), t(b.plan.title)); pair(a.plan.steps, b.plan.steps, "Step in the plan", (x) => `${t(x.text)}, ${x.before} days before`);
  for (const k of new Set([...Object.keys(a.heads), ...Object.keys(b.heads)]) as Set<HeadId>) add(`Heading of “${k === "open" ? "Opening hours" : partName(b.trade, k)}”`, a.heads[k] ? `${t(a.heads[k]!.h)}. ${t(a.heads[k]!.p)}` : "", b.heads[k] ? `${t(b.heads[k]!.h)}. ${t(b.heads[k]!.p)}` : "");
  for (let d = 0; d < 7; d++) add(dayName(d, "en"), h(a.hours[d]), h(b.hours[d]));
  return out;
}

/** Finds the item an AI edit means: by id when the name agrees, else by a name that only one item has. -1 when unsure. */
export function pickItem(items: { id: string; name: string }[], id: string, was: string): number {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const byId = items.findIndex((x) => x.id === id);
  if (byId >= 0 && same(items[byId].name, was)) return byId;
  const named = items.map((x, i) => (was && same(x.name, was) ? i : -1)).filter((i) => i >= 0);
  return named.length === 1 ? named[0] : -1;
}

/** A long text before and after, cut so that the first word that differs is always in view. */
export function around(was: string, now: string, max = 110): [string, string] {
  let i = 0; while (i < was.length && i < now.length && was[i] === now[i]) i++;
  const long = Math.max(was.length, now.length) > max, from = long && was && now && i > max / 2 ? was.lastIndexOf(" ", i - 30) + 1 : 0;
  const cut = (s: string) => { const x = s.slice(from); return `${from ? "…" : ""}${x.length > max ? `${x.slice(0, max - 2)}…` : x}`; };
  return [was && cut(was), now && cut(now)];
}
