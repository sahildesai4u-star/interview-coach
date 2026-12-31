import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { flat, parts, type Facts } from "../src/lib/answers.ts";
import { access, emptyBill, dueMails } from "../src/lib/billing.ts";
import { BUILT_FROM, GRACE_DAYS, GST, TRIAL_DAYS } from "../src/lib/config.ts";
import { LANGS } from "../src/lib/types.ts";

const read = (p: string) => readFileSync(join(import.meta.dirname, "..", p), "utf8");
const base: Facts = { amount: "₹999", gst: "", builtFrom: 0, waOff: true }, DAY = 86_400_000, T0 = Date.UTC(2026, 11, 26, 6), END = T0 + TRIAL_DAYS * DAY;
const all: Facts[] = [base, { ...base, amount: null }, { ...base, waOff: false }, ...(["none", "included"] as const).flatMap((gst) => [{ ...base, gst, builtFrom: 12000 }, { ...base, gst, amount: null }])];

test("every question and answer stands in all three languages, each in its own letters", () => {
  for (const f of all) for (const p of parts(f)) for (const x of [p.h, ...p.list.flatMap((q) => [q.q, q.a])]) {
    for (const l of LANGS) assert.ok(x[l].trim(), JSON.stringify(x));
    assert.doesNotMatch(x.en, /[\u0900-\u097f]/); assert.match(x.mr, /[\u0900-\u097f]/); assert.match(x.hi, /[\u0900-\u097f]/); assert.notEqual(x.mr, x.hi);
    for (const l of LANGS) assert.doesNotMatch(x[l], /[<>—–०-९]|undefined|null|NaN| {2}/, x[l]);
    // Sentences end the way each language ends them.
    if (x.en.endsWith(".")) { assert.match(x.mr, /\.$/); assert.match(x.hi, /।$/); assert.doesNotMatch(x.mr, /।/); }
  }
});
test("the numbers in an answer are the same in every language", () => {
  const nums = (s: string) => (s.match(/\d+(?:,\d+)*/g) || []).sort().join(" ");
  for (const f of all) for (const x of parts(f).flatMap((p) => p.list)) for (const l of LANGS) assert.equal(nums(x.a[l]), nums(x.a.en), `${x.id} ${l}`);
});
test("each question has one id and is asked once", () => {
  const list = parts(all[3]).flatMap((p) => p.list); assert.equal(new Set(list.map((x) => x.id)).size, list.length);
  for (const l of LANGS) assert.equal(new Set(list.map((x) => x.q[l])).size, list.length);
});
test("nothing is said about GST or a starting price while it is not set", () => {
  for (const l of LANGS) { const s = JSON.stringify(flat(parts(base), l)); assert.doesNotMatch(s, /GST/); }
  assert.match(JSON.stringify(flat(parts({ ...base, gst: "none" }))), /isn’t registered for GST/);
  assert.match(flat(parts({ ...base, builtFrom: 12000 }), "en", ["built"])[0][1], /^It starts at ₹12,000\. You get a written quote/);
});
test("as decided on 31 December 2026: no GST is charged, and no price is named for a site that we build", () => {
  assert.equal(GST, "none"); assert.equal(BUILT_FROM, 0);
  for (const l of LANGS) {
    const of = (id: string) => flat(parts({ amount: "₹999", waOff: true }), l, [id])[0][1];
    assert.match(of("gst"), /₹999.*Proveo.*GST/); assert.doesNotMatch(of("built"), /₹|\d/);
  }
  for (const f of ["src/front/parts.tsx", "src/front/hand.ts"]) assert.doesNotMatch(read(f), /(?:₹|Rs\.? ?)\s?\d{1,2},\d{3}/, f);
});
test("the answers agree with what the site does", () => {
  const say = (id: string) => flat(parts(base), "en", [id])[0][1];
  // Cancel: the button and the tab carry the names that the answer gives.
  assert.match(say("cancel"), /go to Plan and press Stop Autopay/);
  assert.match(read("src/app/(app)/c/[id]/plan/actions.tsx"), />Stop Autopay</); assert.match(read("src/app/(app)/c/[id]/shell.tsx"), />Plan</); assert.match(read("src/app/(app)/c/[id]/shell.tsx"), />Messages</);
  // After cancelling: open for what is paid, then paused. In the free days: open until they end.
  const c = (bill = {}) => ({ status: "approved" as const, dueBy: null, live: {} as never, approvedAt: T0, held: false, trialEndsAt: END, sent: {}, bill: { ...emptyBill(), ...bill } });
  assert.equal(access(c({ status: "cancelled", paidUntil: END + 30 * DAY }), END + 29 * DAY).open, true); assert.equal(access(c({ status: "cancelled", paidUntil: END + 30 * DAY }), END + 31 * DAY).why, "paused");
  assert.equal(access(c({ status: "cancelled" }), END - DAY).open, true); assert.equal(access(c({ status: "cancelled" }), END + 1).why, "paused");
  // Two emails before the free days end.
  const kinds = new Set<string>(); for (let d = 0; d < TRIAL_DAYS; d++) for (const m of dueMails(c(), T0 + d * DAY)) kinds.add(m.kind); assert.deepEqual([...kinds].sort(), ["trial1", "trial5"]);
  // Refunds, 12 months, and the bank's day before are said the same way in the terms.
  const terms = read("src/app/(front)/terms/page.tsx");
  for (const x of ["taken by mistake", "more than 3 days because of us", "paused for 12 months", "a day before", "you decide again before a new price is charged", "no share of your sales"]) assert.ok(terms.includes(x), x);
  assert.match(say("requests"), /90 days/); assert.match(read("src/lib/requests.ts"), /KEEP = 90 \* DAY/); assert.equal(GRACE_DAYS, 7);
  assert.match(read("src/app/(app)/c/[id]/plan/actions.tsx"), /₹5 or so may be taken now and given back/);
});
