import test from "node:test";
import assert from "node:assert/strict";
import { TRADE, leftOut } from "../src/lib/trades.ts";
import { FRONT } from "../src/lib/front-words.ts";
import { TRADE_SAMPLES } from "../src/lib/samples-trades.ts";
import { sampleOf, allDesigns } from "../src/lib/sample-of.ts";
import { claimIn, cleanSite, findings, nameProblem, onlyFactsChanged } from "../src/lib/rules.ts";
import { say, meets } from "../src/lib/say.ts";
import { aboutOf } from "../src/lib/about.ts";
import { TRADES, type Site, type TradeId } from "../src/lib/types.ts";

test("every kind has its page, its words, its designs and a sample that could go live", () => {
  assert.equal(new Set(TRADES.map((t) => FRONT[t].path)).size, TRADES.length);
  for (const t of TRADES) {
    assert.ok(FRONT[t].faq.length >= 2 && FRONT[t].does.length === 3 && TRADE[t].check.length >= 3, t); assert.ok(FRONT[t].title.length <= 75 && FRONT[t].desc.length <= 200, `${t} ${FRONT[t].title.length} ${FRONT[t].desc.length}`);
    for (const k of TRADE[t].kinds) assert.ok(TRADE[t].worlds.includes(k.world), `${t} ${k.label}`);
  }
  for (const [t, s] of Object.entries(TRADE_SAMPLES)) { const c = cleanSite(s); assert.deepEqual(findings(c).filter((f) => f.must), [], t); assert.equal(c.trade, t); assert.equal(c.rates.length, s.rates.length); assert.equal(c.batches.length, s.batches.length); }
  assert.equal(allDesigns().length, 24); assert.equal(sampleOf("salon", "nope"), null); for (const d of allDesigns()) { const s = sampleOf(d.trade, d.world)!; assert.deepEqual(findings(cleanSite(s)).filter((f) => f.must), [], `${d.trade} ${d.world}`); }
});
test("only clinics are kept from offers and customers' words, and nobody may promise", () => {
  const more = { offers: [{ id: "o", text: { en: "10% off", mr: "", hi: "" }, till: "2027-01-31" }], praise: [{ id: "p", by: "Meera", text: "Lovely haircut", when: "", ok: true }] };
  const salon = cleanSite({ ...TRADE_SAMPLES.salon, ...more }), clinic = cleanSite({ ...TRADE_SAMPLES.salon, ...more, trade: "clinic" });
  assert.equal(salon.offers.length, 1); assert.equal(salon.praise.length, 1); assert.equal(clinic.offers.length, 0); assert.equal(clinic.praise.length, 0);
  assert.ok(claimIn("100% guaranteed selection in JEE", "classes")); assert.ok(claimIn("Lose 10 kilos in 30 days", "gym")); assert.equal(claimIn("30 days guarantee on our work", "home"), null); assert.equal(claimIn("Ten minutes from the station", "food"), null);
});
test("names that belong to someone else, and work we don't take yet", () => {
  for (const [n, t] of [["Tata Motors Service", "home"], ["SBI Loans", "other"], ["Lakme Salon", "salon"]] as [string, TradeId][]) assert.ok(nameProblem(n, t), n);
  for (const n of ["Aarsa Salon", "Gold Star Tailors", "Nritya Dance School"]) assert.equal(nameProblem(n, "other")?.stop ?? false, false, n);
  for (const x of ["Medical store", "Personal loans", "Astrologer", "Pest control"]) assert.ok(leftOut(x), x);
  for (const x of ["Hair spa and salon", "Dance school", "Wedding photography", "Gold Star Tailors"]) assert.equal(leftOut(x), null, x);
});
test("prices, batches and sold-out marks go live at once, offers and photos wait", () => {
  const live = cleanSite(TRADE_SAMPLES.food), ch = (x: Partial<Site>) => onlyFactsChanged(live, cleanSite({ ...live, ...x }));
  assert.ok(ch({ rates: live.rates.map((r, i) => (i ? r : { ...r, price: 25, out: true })) })); assert.ok(!ch({ offers: [{ ...live.offers[0], till: "2027-12-31" }] })); assert.ok(!ch({ rates: live.rates.map((r, i) => (i ? r : { ...r, photo: "a".repeat(32) })) })); assert.ok(!ch({ fssai: "12345678901234" }));
  const cl = cleanSite(TRADE_SAMPLES.classes); assert.ok(onlyFactsChanged(cl, cleanSite({ ...cl, batches: cl.batches.map((b, i) => (i ? b : { ...b, full: true, fee: 2000 })) })));
});
test("a request may only name what the site itself lists", () => {
  const now = Date.parse("2026-12-28T04:30:00Z"), s = cleanSite(TRADE_SAMPLES.salon), a = JSON.stringify(aboutOf(s, { picks: ["wcut", "nope", "<b>"], batch: "", people: 0, area: "" } as never));
  assert.ok(a.includes("Women") && !a.includes("nope") && !a.includes("<b>"));
  const b = TRADE_SAMPLES.classes.batches[0], m = meets(b, now, 3); assert.equal(m.length, 3); assert.ok(m.every((d) => b.days.includes(d.day)));
});
test("no word of a clinic is left on another kind's page", () => {
  for (const t of TRADES) if (t !== "clinic") for (const k of ["ask", "askLead", "askLead2", "sentText", "sentWa", "waNote", "noHealth", "draftAsk", "doctors", "rates", "restingText", "timings", "atclinic"] as const) assert.doesNotMatch(say(k, "en", t), /clinic|patient|doctor/i, `${t} ${k}`);
});
