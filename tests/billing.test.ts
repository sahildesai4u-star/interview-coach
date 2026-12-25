import test from "node:test";
import assert from "node:assert/strict";
import { access, addMonth, applyEvent, dueMails, emptyBill, GRACE, SETTLE } from "../src/lib/billing.ts";
import type { Bill } from "../src/lib/types.ts";

const DAY = 86_400_000, T0 = Date.UTC(2026, 11, 26, 6), END = T0 + 14 * DAY;
const c = (bill: Partial<Bill> = {}, more = {}) => ({ live: {} as never, approvedAt: T0, held: false, trialEndsAt: END, sent: {}, bill: { ...emptyBill(), sub: "s1", startAt: END, ...bill }, ...more });
const ev = (type: string, extra = {}) => ({ type: `subscription.${type}`, sub: "s1", ...extra });

test("trial: open for 14 days, then paused without Autopay", () => {
  assert.equal(access(c(), T0 + 13.9 * DAY).why, "trial");
  assert.deepEqual(access(c(), END), { open: false, why: "paused", until: null });
});
test("not approved or held: never open", () => {
  assert.equal(access(c({}, { live: null }), T0).open, false);
  assert.equal(access(c({ status: "active", paidUntil: END + 99 * DAY }, { held: true }), T0).why, "held");
});
test("Autopay on: first charge at the end of the trial, open while the bank answers", () => {
  let b = applyEvent(c({ status: "created" }).bill, ev("authenticated"), T0);
  assert.equal(b.status, "authenticated");
  assert.equal(access(c(b), END + DAY).why, "waiting");
  assert.equal(access(c(b), END + SETTLE + 1).open, false);
  b = applyEvent(b, ev("charged", { payment: { id: "p1", inr: 999 } }), END + DAY);
  assert.equal(b.paidUntil, addMonth(END));
  assert.equal(access(c(b), END + 5 * DAY).why, "paid");
});
test("the same charge twice counts once", () => {
  const b = applyEvent(c({ status: "active" }).bill, ev("charged", { payment: { id: "p1", inr: 999 } }), END);
  const again = applyEvent(b, ev("charged", { payment: { id: "p1", inr: 999 } }), END + 1000);
  assert.equal(again.paidUntil, b.paidUntil);
  assert.equal(again.charges.length, 1);
});
test("a failed charge keeps the site up for 7 days, counted from the first failure", () => {
  const due = addMonth(END);
  let b = applyEvent(c({ status: "active", paidUntil: due }).bill, ev("pending"), due);
  b = applyEvent(b, ev("pending"), due + DAY);
  b = applyEvent(b, ev("halted"), due + 3 * DAY);
  assert.equal(b.failedAt, due);
  assert.equal(access(c(b), due + 6.9 * DAY).why, "grace");
  assert.equal(access(c(b), due + GRACE).open, false);
  b = applyEvent(b, ev("charged", { payment: { id: "p9", inr: 999 } }), due + 8 * DAY);
  assert.equal(access(c(b), due + 9 * DAY).open, true);
});
test("cancelled in the UPI app: up to the end of the paid month, then paused", () => {
  const due = addMonth(END);
  const b = applyEvent(c({ status: "active", paidUntil: due }).bill, ev("cancelled"), END + 2 * DAY);
  assert.equal(access(c(b), due - 1).why, "ending");
  assert.equal(access(c(b), due).open, false);
});
test("cancelled during the trial: the free days stay", () => {
  const b = applyEvent(c({ status: "authenticated" }).bill, ev("cancelled"), T0 + DAY);
  assert.equal(access(c(b), T0 + 10 * DAY).why, "trial");
  assert.equal(access(c(b), END).open, false);
});
test("messages for another subscription, or late ones, change nothing", () => {
  const b = c({ status: "active", paidUntil: END + 30 * DAY }).bill;
  assert.equal(applyEvent(b, { type: "subscription.cancelled", sub: "old" }, T0), b);
  const off = applyEvent(b, ev("cancelled"), T0);
  assert.equal(applyEvent(off, ev("activated"), T0).status, "cancelled");
  assert.equal(applyEvent(b, ev("authenticated"), T0).status, "active");
});
test("month ends", () => {
  assert.equal(new Date(addMonth(Date.UTC(2027, 0, 31, 6))).toISOString().slice(0, 10), "2027-02-28");
  assert.equal(new Date(addMonth(Date.UTC(2026, 11, 15))).toISOString().slice(0, 10), "2027-01-15");
});
test("reminders: once each, none with Autopay on", () => {
  assert.deepEqual(dueMails(c(), T0 + DAY), []);
  assert.equal(dueMails(c(), END - 4 * DAY)[0].kind, "trial5");
  assert.equal(dueMails(c(), END - DAY)[0].kind, "trial1");
  assert.deepEqual(dueMails(c({}, { sent: { [`trial1:${END}`]: 1 } }), END - DAY), []);
  assert.deepEqual(dueMails(c({ status: "authenticated" }), END - DAY), []);
  assert.equal(dueMails(c(), END + DAY)[0].kind, "paused");
  assert.equal(dueMails(c({ status: "pending", failedAt: END }), END + DAY)[0].kind, "failed");
});
