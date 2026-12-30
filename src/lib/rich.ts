import { FAMILY_IDS } from "../rich/colours.ts";
import { FRAMES, LIGHTS, PLACES } from "../rich/kit.ts";
import { IDEAS } from "../rich/ideas.ts";
import { DRESSES, SHAPES, type IdeaId, type LetterId, type Rich, type TradeId } from "./types.ts";

/** Which ideas suit which kind, the most fitting first. An idea may serve several kinds with another cast. */
export const IDEAS_FOR: Record<TradeId, IdeaId[]> = {
  clinic: ["tree", "rain", "road"], salon: ["hair", "hand", "mirror", "shutter", "tree", "rain"], classes: ["kites", "tree", "road", "rep", "rain"], food: ["pour", "shutter", "road", "rain", "tree"],
  gym: ["rep", "tree", "kites"], shop: ["shutter", "road", "rain", "kites"], home: ["house", "road", "rain"], other: ["road", "tree", "rain", "shutter", "kites", "house"],
};
/** Casts that make no sense for a kind, whatever the AI says. */
const NOT: Partial<Record<TradeId, Partial<Record<IdeaId, string[]>>>> = {
  clinic: { road: ["tiffin", "cloth", "camera", "flowers", "music", "paint", "plants", "tools", "books"], rain: ["petals"] }, salon: { shutter: ["cloth", "books", "jars", "plants", "toys", "pots", "cakes", "shoes", "tools"] }, classes: { rep: ["gym", "rope"], road: ["tiffin", "tools", "cloth", "flowers", "plants", "paint"] },
  food: { shutter: ["cloth", "books", "plants", "toys", "bottles", "shoes", "tools"], road: ["books", "tools", "cloth", "camera", "music", "paint"] }, gym: { kites: ["school", "maths", "science", "language", "computer", "music", "art"] }, shop: { road: ["tiffin", "camera", "music"], kites: ["school", "maths", "science", "language", "computer"] }, home: { road: ["tiffin", "books", "camera", "flowers", "music"], rain: ["petals"] },
};
export const castsOf = (t: TradeId, i: IdeaId) => Object.keys(IDEAS[i].casts).filter((c) => !NOT[t]?.[i]?.includes(c));
export const framesOf = (i: IdeaId) => FRAMES.filter((f) => f !== "middle" || i === "kites");
export const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0; return h; };
const of = <T>(l: readonly T[], n: number) => l[n % l.length];

/** Only the kites leave the sky free in the middle. Every other drawing would stand behind the words there. */
/** A page for a business we know nothing about yet: its own by name, and the same each time it is asked for. */
export function richFor(trade: TradeId, seedText = "", hint: Partial<Rich> = {}): Rich {
  const h = hash(`${trade} ${seedText}`), idea = hint.idea ?? of(IDEAS_FOR[trade].slice(0, 3), h);
  return cleanRich({ idea, cast: castsOf(trade, idea)[0], place: of(PLACES, h >>> 3), light: of(["day", "dawn", "dusk", "day"] as const, h >>> 6), family: of(FAMILY_IDS, h >>> 9), frame: of(["right", "left", "right"] as const, h >>> 13), shape: of(SHAPES, h >>> 15), dress: of(DRESSES, h >>> 17), seed: h % 900, ...hint }, trade)!;
}
/** Only words from our own lists get through. Anything else falls back to something that fits, so a page can't break. */
export function cleanRich(v: unknown, trade: TradeId): Rich | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>, ok = <T extends string>(x: unknown, l: readonly T[], d = 0): T => ((l as readonly string[]).includes(String(x)) ? (x as T) : l[d % l.length]);
  const seed = Number.isInteger(o.seed) && (o.seed as number) >= 0 ? (o.seed as number) % 900 : 7, idea = ok(o.idea, IDEAS_FOR[trade]);
  return { idea, cast: ok(o.cast, castsOf(trade, idea)), place: ok(o.place, PLACES, seed), light: ok(o.light, LIGHTS, 1), family: ok(o.family, FAMILY_IDS, seed), frame: ok(o.frame, framesOf(idea)), shape: ok(o.shape, SHAPES), dress: ok(o.dress, DRESSES), seed };
}
/** How alike two pages would look, from 0 to 10. The idea and the colours are what people notice first. */
export const alike = (a: Rich, b: Rich) => (a.idea === b.idea ? 3 : 0) + (a.idea === b.idea && a.cast === b.cast ? 1 : 0) + (a.family === b.family ? 3 : 0) + (a.place === b.place ? 1 : 0) + (a.frame === b.frame ? 1 : 0) + (a.light === b.light ? 1 : 0);
/** Moves a page away from others of its kind, touching as little as it can: first the colours, then the side, the place and the hour, and the idea only at the end. */
export function apartFrom(r: Rich, others: Rich[], trade: TradeId): Rich {
  const worst = (x: Rich) => others.reduce((m, o) => Math.max(m, alike(x, o)), 0);
  if (worst(r) < 5) return r;
  const free = FAMILY_IDS.map((f, i) => FAMILY_IDS[(FAMILY_IDS.indexOf(r.family) + i * 5) % FAMILY_IDS.length]), tries: Rich[] = [];
  for (const family of free) for (const frame of [r.frame, ...framesOf(r.idea).filter((f) => f !== r.frame)]) for (const place of [r.place, PLACES[(PLACES.indexOf(r.place) + 3) % 8], PLACES[(PLACES.indexOf(r.place) + 5) % 8]]) tries.push({ ...r, family, frame, place });
  for (const idea of IDEAS_FOR[trade].filter((i) => i !== r.idea).slice(0, 3)) for (const family of free) tries.push(cleanRich({ ...r, idea, cast: "", family }, trade)!);
  const cost = (x: Rich) => worst(x) * 10 + (x.idea !== r.idea ? 6 : 0) + (x.family !== r.family ? 2 : 0) + (x.place !== r.place ? 3 : 0) + (x.frame !== r.frame ? 1 : 0);
  return tries.reduce((m, x) => (cost(x) < cost(m) ? x : m), r);
}
/** Lettering that sits well with each family, used until someone picks another. */
export const LETTERS_FOR: Record<string, LetterId> = { aboli: "rozha", neel: "khand", kesar: "yatra", jamun: "baloo", peepal: "palanquin", rani: "baloo", barkha: "eczar", sindoor: "khand", mogra: "gotu", kokum: "rozha", tamba: "tillana", samudra: "palanquin", haldi: "baloo", chandni: "eczar" };
/** What the front pages draw for each kind an owner can pick, in the order of TRADE[..].kinds. */
const KIND: Record<TradeId, [IdeaId, string, Rich["place"], Rich["family"], Rich["light"]][]> = {
  clinic: [["tree", "neem", "lane", "peepal", "dawn"], ["tree", "gulmohar", "garden", "sindoor", "day"], ["tree", "champa", "hills", "mogra", "dawn"], ["road", "parcels", "towers", "samudra", "day"], ["rain", "sun", "garden", "chandni", "day"], ["road", "parcels", "sea", "neel", "dawn"], ["tree", "amaltas", "towers", "haldi", "day"], ["tree", "banyan", "farm", "tamba", "dusk"], ["rain", "rain", "towers", "barkha", "day"], ["tree", "banyan", "towers", "samudra", "day"]],
  salon: [["mirror", "unisex", "towers", "jamun", "dusk"], ["hair", "mogra", "sea", "aboli", "day"], ["mirror", "barber", "lane", "sindoor", "day"], ["hand", "nails", "garden", "kokum", "day"], ["hand", "bridal", "lane", "rani", "dusk"]],
  classes: [["kites", "maths", "towers", "samudra", "day"], ["kites", "science", "hills", "neel", "dawn"], ["kites", "language", "lane", "kesar", "day"], ["kites", "computer", "towers", "jamun", "dusk"], ["kites", "music", "garden", "aboli", "day"]],
  food: [["pour", "chai", "train", "tamba", "dawn"], ["shutter", "cakes", "lane", "aboli", "day"], ["pour", "thali", "market", "kesar", "dusk"], ["road", "tiffin", "train", "neel", "day"], ["pour", "sweets", "lane", "rani", "day"]],
  gym: [["rep", "gym", "towers", "haldi", "dusk"], ["rep", "yoga", "sea", "kokum", "dawn"], ["rep", "dance", "garden", "jamun", "day"], ["rep", "fight", "hills", "sindoor", "dawn"], ["rep", "cricket", "garden", "peepal", "day"]],
  shop: [["shutter", "cloth", "market", "rani", "day"], ["road", "cloth", "lane", "sindoor", "day"], ["shutter", "gifts", "towers", "chandni", "dusk"], ["shutter", "books", "sea", "samudra", "dusk"], ["shutter", "pots", "market", "tamba", "day"], ["road", "plants", "garden", "mogra", "dawn"], ["shutter", "jars", "lane", "kesar", "day"]],
  home: [["house", "cool", "towers", "sindoor", "day"], ["house", "water", "lane", "samudra", "day"], ["house", "clean", "garden", "peepal", "day"], ["house", "paint", "towers", "kesar", "dusk"], ["house", "wood", "hills", "tamba", "day"]],
  other: [["road", "camera", "hills", "haldi", "dusk"]],
};
export const richForKind = (trade: TradeId, i: number): Rich => { const l = KIND[trade], [idea, cast, place, family, light] = l[i] ?? l[0]; return cleanRich({ idea, cast, place, family, light, frame: "right", shape: "round", dress: "fields", seed: 3 + i * 7 }, trade)!; };
