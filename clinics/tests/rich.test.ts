import test from "node:test";
import assert from "node:assert/strict";
import { applyDesign, designGuide, designSchema } from "../src/lib/design.ts";
import { guardPlan, guardSizes } from "../src/lib/facts.ts";
import { alike, apartFrom, castsOf, cleanRich, framesOf, IDEAS_FOR, richFor, richForKind } from "../src/lib/rich.ts";
import { cleanSite, findings } from "../src/lib/rules.ts";
import { dressed, EXTRA, looksFor } from "../src/lib/samples-rich.ts";
import { FULL_SAMPLE } from "../src/lib/sample-of.ts";
import { TRADE } from "../src/lib/trades.ts";
import { GOOD, ICONS, IDEA_IDS, PAYS, SPOKEN, TRADES, type Rich, type TradeId } from "../src/lib/types.ts";
import { contrast, FAMILY_IDS, tokens } from "../src/rich/colours.ts";
import { IDEAS } from "../src/rich/ideas.ts";
import { FRAMES, LIGHTS, PLACES, type Room } from "../src/rich/kit.ts";
import { GOOD_SPOT, ICON_SPOT, ownSpot, PAY_SPOT, SPOKEN_LETTER, spotOf, spotsFor } from "../src/rich/spot-for.ts";
import { SPOTS, type SpotId } from "../src/rich/spots.ts";
import { uniform } from "../src/rich/uniform.ts";

const names = new Set(Object.keys(tokens("aboli", "day", false)).concat("run", "fall", "side", "h", "mr"));
const sound = (svg: string, what: string) => {
  assert.ok(svg.length > 20, what); assert.ok(!/NaN|undefined|Infinity|null|\[object/.test(svg), `${what}: ${/.{40}(NaN|undefined|Infinity|null|\[object).{20}/.exec(svg)?.[0]}`); assert.ok(!/<script|javascript:|onload|href=/i.test(svg), what);
  const open: string[] = []; for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) { if (m[3]) continue; if (m[1]) assert.equal(open.pop(), m[2], `${what} closes ${m[2]}`); else open.push(m[2]); } assert.deepEqual(open, [], what);
  for (const m of svg.matchAll(/var\(--([\w-]+)/g)) assert.ok(names.has(m[1]), `${what} uses a colour that isn't there: ${m[1]}`);
};
test("every drawing is whole: each idea, cast, place, light, side and size", () => {
  let n = 0;
  for (const id of IDEA_IDS) for (const cast of Object.keys(IDEAS[id].casts)) {
    for (const seed of [0, 7, 131, 899]) for (const tall of [true, false]) for (const frame of FRAMES) {
      const mid = !tall && frame === "middle", place = PLACES[(seed + n) % 8], light = LIGHTS[n % 4], R: Room = tall ? { W: 440, H: 560, tall, cx: 0.52, k: 0.8, base: 504, place, light, seed, cast, mid: false, trade: "salon" } : { W: 1440, H: 860, tall, cx: mid ? 0.5 : 0.74, k: mid ? 0.86 : 1.12, base: 748, place, light, seed, cast, mid, trade: "clinic" };
      sound(IDEAS[id].scene(R), `${id} ${cast} ${place} ${light} ${frame} ${tall ? "tall" : "wide"} ${seed}`); n++;
    }
    for (let i = 0; i < 9; i++) sound(IDEAS[id].mark(i, cast), `${id} ${cast} mark ${i}`);
    for (const t of [0, 0.3, 0.62, 1]) sound(IDEAS[id].grow(t, cast), `${id} ${cast} grow ${t}`);
    sound(IDEAS[id].wire(1600, cast), `${id} wire`);
  }
  assert.ok(n > 800);
});
test("every pair of ink and ground can be read, in every family and light", () => {
  for (const f of FAMILY_IDS) for (const l of LIGHTS) for (const d of [false, true]) { const t = tokens(f, l, d);
    for (const [ink, ground] of [["say", "sk1"], ["say", "sk2"], ["say", "far"], ["grk", "gr"], ["f0k", "f0"], ["f1k", "f1"], ["f2k", "f2"], ["f3k", "f3"], ["ak", "a"], ["bk", "b"], ["tx", "bg"], ["soft", "bg"], ["btnk", "btn"], ["dkk", "dk"], ["deep", "g"], ["deep", "paper"]]) assert.ok(contrast(t[ink], t[ground]) >= 4.5, `${f} ${l} ${d} ${ink} on ${ground} ${contrast(t[ink], t[ground]).toFixed(2)}`); }
});
test("whatever is asked for, a look comes out that can be drawn", () => {
  for (const t of TRADES) for (const v of [{}, { idea: "flamingo", cast: "<svg>", place: 4, light: null, family: "x;}", frame: "up", shape: [], dress: {}, seed: "9" }, { idea: "hair", cast: "gym" }, { idea: "house", place: "sea", seed: -4 }, { seed: 1e9 }]) {
    const r = cleanRich(v, t)!; assert.ok(IDEAS_FOR[t].includes(r.idea) && castsOf(t, r.idea).includes(r.cast) && framesOf(r.idea).includes(r.frame) && FAMILY_IDS.includes(r.family) && r.seed >= 0 && r.seed < 900, `${t} ${JSON.stringify(r)}`);
  }
  assert.equal(cleanRich(null, "salon"), null); for (const t of TRADES) TRADE[t].kinds.forEach((_, i) => { const r = richForKind(t, i); assert.deepEqual(cleanRich(r, t), r); });
});
test("thirty businesses of one kind in one area don't look alike", () => {
  for (const t of TRADES) { const all: Rich[] = [];
    for (let i = 0; i < 30; i++) { const r = apartFrom(richFor(t, `Shop ${i}`), all, t); for (const o of all) assert.ok(alike(r, o) < 7, `${t} ${i} ${JSON.stringify(r)} ${JSON.stringify(o)}`); all.push(r); }
    assert.ok(new Set(all.slice(0, 12).map((r) => `${r.idea}${r.family}`)).size === 12, t); }
});
test("the samples hold up, and three of a kind are far apart", () => {
  for (const t of TRADES) { const base = FULL_SAMPLE(t), s = cleanSite(dressed(base)); assert.deepEqual(findings(s).filter((f) => f.must), [], t); assert.deepEqual(s.rich, EXTRA[t].rich, t); assert.equal(s.finder.ways.length, EXTRA[t].finder!.ways.length);
    const ids = new Set([...s.rates, ...s.services, ...s.batches].map((x) => x.id)); for (const w of s.finder.ways) for (const p of w.picks) assert.ok(ids.has(p), `${t} ${p}`);
    const l = looksFor(t, base); for (const x of l) assert.deepEqual(cleanRich(x.rich, t), x.rich, `${t} ${x.id}`); for (const a of l) for (const b of l) if (a !== b) assert.ok(alike(a.rich, b.rich) <= 4, `${t} ${a.id} ${b.id}`);
    assert.ok(!JSON.stringify([EXTRA[t], l]).toLowerCase().includes("flamingo")); }
});
const T3 = (en: string, mr = "म", hi = "ह") => ({ en, mr, hi });
test("a design from the AI is held to the owner's facts", () => {
  const s = cleanSite({ ...FULL_SAMPLE("salon"), rich: null }), source = "Hair colour is 1800 short, 2600 medium and 3800 long. For weddings do colour 10 days before and facial 2 days before.";
  const out = { look: { idea: "hand", cast: "bridal", place: "lane", light: "dusk", family: "rani", frame: "left", shape: "arch", dress: "bold", letters: "yatra", motion: "lively" }, why: "Your street is known for mehendi, so a painted hand opens the page.", tagline: T3("Come with tangles, leave with a braid"), order: "rates, finder, plan, timings, find, nonsense",
    heads: [{ part: "rates", h: T3("Set your length, then tick"), p: T3("") }, { part: "timings", h: T3("Navi Mumbai’s No. 1 chairs"), p: T3("") }, { part: "doctors", h: T3("Over 5000 happy brides"), p: T3("") }, { part: "hack", h: T3("x"), p: T3("") }],
    finder: { ask: T3("How much time do you have?"), ways: [{ text: T3("Ten minutes"), note: T3("Walk in."), picks: ["thr", "nope"], room: "bath" }, { text: T3("A slow afternoon"), note: T3("We guarantee 100% results"), picks: ["spa"] }, { text: T3("Nothing"), note: T3(""), picks: ["zzz"] }] },
    plan: { title: T3("Work back"), what: T3("Date of the wedding"), steps: [{ before: 10, text: T3("Colour") }, { before: 2, text: T3("Facial") }, { before: 5, text: T3("Something made up") }, { before: 0, text: T3("Blow-dry") }] },
    sizes: { ask: T3("How long is your hair?"), steps: [T3("Short"), T3("Medium"), T3("Long")], prices: [{ id: "col", at: [1800, 2600, 3800] }, { id: "wcut", at: [500, 600, 777] }, { id: "spa", at: [900] }] } };
  const { site: n, why } = applyDesign(out, s, source, []);
  assert.equal(n.rich!.idea, "hand"); assert.equal(n.letters, "yatra"); assert.ok(why.includes("mehendi")); assert.deepEqual(Object.keys(n.heads), ["rates"]); assert.equal(n.order[0], "rates"); assert.equal(n.order.at(-1), "find"); assert.equal(n.order.length, s.order.length);
  assert.equal(n.finder.ways.length, 2); assert.deepEqual(n.finder.ways[0].picks, ["thr"]); assert.equal(n.finder.ways[0].room, ""); assert.equal(n.finder.ways[1].note.en, "");
  assert.deepEqual(n.plan.steps.map((x) => x.before).sort(), [0, 10, 2]); assert.deepEqual(n.rates.find((r) => r.id === "col")!.at, [1800, 2600, 3800]); assert.equal(n.rates.find((r) => r.id === "spa")!.at, undefined);
  for (const bad of [{}, { look: "x", heads: 4, finder: [], plan: null, sizes: { steps: 9 } }, { look: { idea: "<img onerror=1>" }, tagline: T3("Best salon in the city") }]) { const m = applyDesign(bad as never, s, "", []).site; assert.ok(m.rich); assert.equal(m.tagline.en, s.tagline.en); assert.deepEqual(m.rates.map((r) => r.price), s.rates.map((r) => r.price)); }
});
test("made-up steps and prices by size are dropped", () => {
  assert.equal(guardPlan({ title: T3("a"), what: T3("b"), steps: [{ id: "a", before: 9, text: T3("x") }] }, "we do weddings").steps.length, 0);
  assert.equal(guardSizes({ id: "a", name: T3("a"), price: 100, at: [100, 200] }, "it is 100", false).at, undefined);
});
test("the AI is told of every choice it has, and of nothing it hasn't", () => {
  for (const t of TRADES as readonly TradeId[]) { const g = designGuide(t, [richFor(t, "a")], null), schema = JSON.stringify(designSchema(t)); for (const i of IDEAS_FOR[t]) assert.ok(g.includes(`- ${i}:`)); assert.ok(!/flamingo|antony/i.test(g + schema)); assert.ok(schema.length < 7000, `${t} ${schema.length}`); if (t === "clinic") assert.ok(!schema.includes('"sizes"') && !schema.includes('"plan"')); }
});
test("every small picture is whole, and every icon, promise, payment and trade has one", () => {
  for (const [id, svg] of Object.entries(SPOTS)) sound(svg, `picture ${id}`);
  for (const [ids, map] of [[ICONS, ICON_SPOT], [GOOD, GOOD_SPOT], [PAYS, PAY_SPOT]] as [readonly string[], Record<string, SpotId>][]) for (const id of ids) assert.ok(SPOTS[map[id]], id);
  for (const id of SPOKEN) assert.ok(SPOKEN_LETTER[id], id);
  for (const t of TRADES) { assert.ok(SPOTS[ownSpot(t)], t); for (const i of [0, 1, 2, 3]) sound(uniform(t, i).art, `uniform ${t} ${i}`); }
});
test("a picture beside a line says the same as the line, or there are none", () => {
  for (const [text, trade, want] of [["Root canal treatment", "clinic", "toothroot"], ["Three months", "gym", "months3"], ["One month", "gym", "month"], ["Batata vada", "food", "fritter"], ["Haircut", "salon", "scissors"], ["Tap repair", "home", "tap"], ["Cricket set", "shop", "bat"]] as [string, TradeId, string][]) assert.equal(spotOf(text, trade), want, text);
  assert.equal(spotsFor([{ id: "a", text: "Qwerty" }, { id: "b", text: "Zxcvb" }, { id: "c", text: "Plugh" }], "shop"), null);
  for (const x of ["<script>alert(1)</script>", "constructor", "__proto__", "toString"]) { const s = spotOf(x, "shop"); assert.ok(s === null || Object.hasOwn(SPOTS, s), x); }
});
