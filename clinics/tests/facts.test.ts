import test from "node:test";
import assert from "node:assert/strict";
import { allVeg, goodSaid, guardRate, hoursFrom, numbersIn, putRight, siteFrom } from "../src/lib/facts.ts";
import { cleanSite, emptySite, oldTimes, onlyFactsChanged } from "../src/lib/rules.ts";
import { partial } from "../src/lib/partial.ts";

const src = "Dr Asha Kulkarni MBBS, DCH. MMC reg 2014/05/1234. Consultation 400, follow up २००, ECG 1,500, package 2.5k";
test("numbers a clinic writes", () => { const n = numbersIn(src); for (const x of [400, 200, 1500, 2500]) assert.ok(n.has(x), String(x)); assert.ok(!n.has(600)); });
test("facts the clinic never gave are dropped", () => {
  const t = (en: string) => ({ en, mr: en, hi: en });
  const v = { rates: [{ name: t("Consultation"), price: 400 }, { name: t("X-ray"), price: 600 }], doctors: [{ name: t("Dr Asha Kulkarni"), role: t("Children's doctor"), quals: "MBBS, DCH, MD Paediatrics", reg: "2014/05/1234", council: "Maharashtra Medical Council" }, { name: t("Dr B"), role: t("x"), quals: "BDS", reg: "A-9999", council: "" }] };
  const s = siteFrom(v, emptySite(), src, false);
  assert.deepEqual(s.rates.map((r) => r.price), [400, null]);
  assert.equal(s.doctors[0].quals, "MBBS, DCH"); assert.equal(s.doctors[0].reg, "2014/05/1234"); assert.equal(s.doctors[0].council, "");
  assert.equal(s.doctors[1].quals, ""); assert.equal(s.doctors[1].reg, "");
  assert.equal(siteFrom(v, emptySite(), src, true).rates[1].check, true);
});
test("phone and photo can't be changed by the AI", () => { const b = { ...emptySite(), phone: "+919820012345" }; assert.equal(siteFrom({ phone: "9999999999", photo: "a".repeat(24) }, b, src, false).phone, "+919820012345"); });
test("hours", () => assert.deepEqual(hoursFrom([{ days: [1, 2], open: "17:30", close: "21:00" }, { days: [1], open: "09:00", close: "12:00" }])[1], [["09:00", "12:00"], ["17:30", "21:00"]]));
test("half-written answers", () => {
  const full = JSON.stringify({ name: { en: "A \"b\"", mr: "अ" }, services: [{ t: "x, y" }, { t: "z" }], n: 3 });
  for (let i = 0; i <= full.length; i++) { const p = partial(full.slice(0, i)); if (p) assert.equal(typeof p, "object"); }
  assert.deepEqual(partial('{"name":{"en":"A","mr":"B"},"services":[{"t":"x"},{"t":"zz'), { name: { en: "A", mr: "B" }, services: [{ t: "x" }] });
});

test("an AI change lands only on the item it names", async () => {
  const { pickItem } = await import("../src/lib/diff.ts");
  const items = [{ id: "r0", name: "First visit" }, { id: "r1", name: "Repeat visit within 7 days" }, { id: "r2", name: "ECG" }, { id: "r3", name: "ECG" }];
  assert.equal(pickItem(items, "r1", "Repeat visit within 7 days"), 1);
  assert.equal(pickItem(items, "r0", "Repeat visit within 7 days"), 1, "a wrong id with a clear name");
  assert.equal(pickItem(items, "r3", "ECG"), 3);
  assert.equal(pickItem(items, "zz", "ECG"), -1, "two with that name");
  assert.equal(pickItem(items, "r0", ""), -1);
  assert.equal(pickItem(items, "r0", "Dressing"), -1);
});

test("two items of a list never share an id, so one price or one batch can't stand for another", () => {
  const t = (en: string) => ({ en, mr: en, hi: en }), say = "Tap repair 200, basin 1200, tank cleaning 900. Morning 6 to 7 fee 800, evening 7 to 8 fee 900";
  for (const same of ["r", "x1", "", undefined]) {
    const s = cleanSite(siteFrom({ rates: [["Tap repair", 200], ["Basin", 1200], ["Tank cleaning", 900]].map(([n, price]) => ({ id: same, name: t(String(n)), price })), batches: ["06:00", "19:00"].map((from, i) => ({ id: same, name: t(`Batch ${i}`), who: t(""), days: [1, 2], from, to: i ? "20:00" : "07:00", fee: i ? 900 : 800, per: "month" })) }, emptySite("gym"), say, false));
    assert.deepEqual(s.rates.map((r) => r.price), [200, 1200, 900]); assert.equal(new Set(s.rates.map((r) => r.id)).size, 3, String(same)); assert.equal(s.batches.length, 2); assert.notEqual(s.batches[0].id, s.batches[1].id);
    assert.deepEqual(s.rates.map((r) => s.rates.find((x) => x.id === r.id)!.price), [200, 1200, 900]);
  }
  // Ids that are already apart stay as they are, because offers, finders and requests point to them.
  assert.deepEqual(cleanSite({ ...emptySite("shop"), rates: [{ id: "aa", name: t("A"), price: 1 }, { id: "bb", name: t("B"), price: 2 }] }).rates.map((r) => r.id), ["aa", "bb"]);
});
test("what is easily guessed needs the owner's own words", () => {
  assert.deepEqual(goodSaid(["womenonly", "ac"], "Gym for all. Ladies batch 11 to 12. AC"), ["ac"]); assert.deepEqual(goodSaid(["womenonly"], "Ladies only gym in Nerul"), ["womenonly"]); assert.deepEqual(goodSaid(["womenonly"], "फक्त महिलांसाठी जिम"), ["womenonly"]);
  assert.deepEqual(goodSaid(["ladydoctor"], "Dr. Meera Udaharan MBBS DCH"), []); assert.deepEqual(goodSaid(["ladydoctor"], "lady doctor available"), ["ladydoctor"]); assert.deepEqual(goodSaid(["warranty"], "30 days guarantee on repair"), ["warranty"]); assert.deepEqual(goodSaid(["womenonly"], "", ["womenonly"]), ["womenonly"]);
  const r = { id: "a", name: { en: "Follow-up", mr: "", hi: "" }, price: 0 }; assert.equal(guardRate(r, "follow up in 7 days free", false).price, 0); assert.equal(guardRate(r, "follow up in 7 days", false).price, null);
  assert.ok(allVeg("Sab eggless hai")); assert.ok(allVeg("Pure veg kitchen")); assert.ok(!allVeg("Veg and chicken puffs, all fresh")); assert.ok(!allVeg("Eggless on request")); assert.ok(!allVeg("all items veg, egg puff 20"));
});

test("a change to a fact also reaches the headings, and an old time in a heading is pointed out", () => {
  const T = (en: string, mr = en, hi = en) => ({ en, mr, hi });
  const s = cleanSite({ ...emptySite("shop"), heads: { timings: { h: T("Open 11 to 8:30, closed Thursday"), p: T("Old books before 6") } }, finder: { ask: T("What for?"), ways: [{ id: "w1", text: T("To sell"), note: T("Come before 6"), picks: [], room: "" }] }, hours: [0, 1, 2, 3, 4, 5, 6].map((d) => (d === 4 ? [] : [["11:00", "20:30"]])) } as never);
  assert.deepEqual(oldTimes(s), []);
  const n = structuredClone(s);
  putRight(n, [{ part: "timings", h: T("Open 11 to 8:30, closed Thursday"), p: T("Old books before 6, on Sunday before 4") }, { part: "rates", h: T("Never there before"), p: T("") }], [{ id: n.finder.ways[0].id, note: T("Come before 4 on Sunday") }], "on sundays only till 4");
  assert.equal(n.heads.timings!.p.en, "Old books before 6, on Sunday before 4"); assert.equal(n.heads.rates, undefined); assert.equal(n.finder.ways[0].note.en, "Come before 4 on Sunday");
  putRight(n, [{ part: "timings", h: T("Open till 9 with 40 chairs"), p: T("") }], [], "make it nicer");
  assert.equal(n.heads.timings!.h.en, "Open 11 to 8:30, closed Thursday", "a number that nobody gave is refused");
  const m = { ...s, hours: s.hours.map((h, d) => (d === 4 ? [["11:00", "20:00"]] : h.length ? [["11:00", "20:00"]] : h)) as typeof s.hours };
  assert.deepEqual(oldTimes(m), ["8:30", "closed Thursday"]);
  assert.ok(onlyFactsChanged(s, { ...m, heads: { timings: { h: T("Open 11 to 8"), p: s.heads.timings!.p } } }) === false, "dropping words is new wording");
  assert.ok(onlyFactsChanged(s, { ...m, heads: { timings: { h: T("Open 11 to 8, closed Monday"), p: s.heads.timings!.p } } }), "a new time in the same words goes live at once");
});
test("a size with its own row keeps its own price, and two sizes of one thing are no slip", async () => {
  const { ownRows } = await import("../src/lib/facts.ts"), { findings } = await import("../src/lib/rules.ts"), { applyDesign } = await import("../src/lib/design.ts"), { TRADE_SAMPLES } = await import("../src/lib/samples-trades.ts");
  const T = (en: string) => ({ en, mr: "म", hi: "ह" }), steps = [T("500 litre"), T("1000 litre")];
  const rows = [{ id: "a", name: T("Tank cleaning"), line: T("500 litre"), price: 700, at: [700, 1000] }, { id: "b", name: T("Tank cleaning"), line: T("1000 litre"), price: 1000 }, { id: "c", name: T("Full service"), price: 900, at: [900, 1200] }];
  assert.deepEqual(ownRows(rows, steps).map((r) => r.at), [undefined, undefined, [900, 1200]]);
  const s = { ...TRADE_SAMPLES.home, rates: rows.map(({ at: _a, ...r }) => r) };
  assert.ok(!findings(s).some((f) => f.text.includes("twice"))); assert.ok(findings({ ...s, rates: [...s.rates, { ...s.rates[0], id: "z" }] }).some((f) => f.text.includes("twice")));
  const { site } = applyDesign({ look: {}, sizes: { ask: T("How big is your tank?"), steps, prices: [{ id: "a", at: [700, 1000] }] } }, s, "500 litre 700 and 1000 litre 1000, service 900", []);
  assert.equal(site.sizes.steps.length, 0); assert.deepEqual(site.rates.map((r) => r.price), [700, 1000, 900]); assert.ok(site.rates.every((r) => !r.at));
});
test("what changed always shows the word that differs", async () => {
  const { around, changes } = await import("../src/lib/diff.ts"), { TRADE_SAMPLES } = await import("../src/lib/samples-trades.ts");
  const q = "Is there a warranty on the work? / कामावर वॉरंटी आहे का? / काम पर वारंटी है क्या? Yes, our work comes with a warranty of ", [a, b] = around(`${q}30 days. Parts have their own.`, `${q}90 days. Parts have their own.`);
  assert.ok(a.startsWith("…") && a.includes("30 days") && b.includes("90 days")); assert.deepEqual(around("Closed", "8 am to 6 pm"), ["Closed", "8 am to 6 pm"]);
  const s = TRADE_SAMPLES.home, h = (en: string) => ({ ...s, heads: { good: { h: { en, mr: "", hi: "" }, p: { en: "", mr: "", hi: "" } } } });
  assert.ok(!changes(h("30 days"), h("90 days"))[0].what.includes("“good”"));
});
test("a new drawing keeps headings that say what the site already says", async () => {
  const { applyDesign } = await import("../src/lib/design.ts"), { TRADE_SAMPLES } = await import("../src/lib/samples-trades.ts"), { cleanSite } = await import("../src/lib/rules.ts");
  const T = (en: string) => ({ en, mr: "म", hi: "ह" }), base = TRADE_SAMPLES.home, hours = base.hours.map((h, i) => (i ? h : [["08:00", "18:00"] as [string, string]]));
  const s = cleanSite({ ...base, hours, faq: [{ id: "q", q: T("Is there a warranty?"), a: T("Yes, 90 days.") }], finder: { ask: T("What is wrong?"), ways: [{ id: "w1", text: T("A tap drips"), note: T("We change it."), picks: [base.services[0].id] }, { id: "w2", text: T("A leak"), note: T("We find it."), picks: [base.services[1].id] }] } });
  const { site: n } = applyDesign({ look: {}, heads: [{ part: "timings", h: T("Sunday till 6"), p: T("") }, { part: "good", h: T("90 days warranty"), p: T("") }, { part: "rates", h: T("Over 5437 homes"), p: T("") }], finder: s.finder }, s, "", []);
  assert.deepEqual([n.heads.timings?.h.en, n.heads.good?.h.en, n.heads.rates], ["Sunday till 6", "90 days warranty", undefined]); assert.deepEqual(n.finder.ways.map((w) => w.id), s.finder.ways.map((w) => w.id));
});
