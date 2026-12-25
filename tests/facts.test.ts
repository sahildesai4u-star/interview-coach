import test from "node:test";
import assert from "node:assert/strict";
import { hoursFrom, numbersIn, siteFrom } from "../src/lib/facts.ts";
import { emptySite } from "../src/lib/rules.ts";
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
