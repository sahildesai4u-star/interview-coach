import test from "node:test";
import assert from "node:assert/strict";
import { access, addMonth, applyEvent, dueMails, emptyBill, GRACE, isOn, readyToTurnOn, SETTLE } from "../src/lib/billing.ts";
import { dueAfter, standing } from "../src/lib/workdays.ts";
import type { Bill } from "../src/lib/types.ts";

const DAY = 86_400_000, T0 = Date.UTC(2026, 11, 26, 6), END = T0 + 14 * DAY;
const c = (bill: Partial<Bill> = {}, more = {}) => ({ status: "approved" as const, dueBy: null as number | null, live: {} as never, approvedAt: T0, held: false, trialEndsAt: END, sent: {}, bill: { ...emptyBill(), sub: "s1", startAt: END, ...bill }, ...more });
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

test("approved is not open: the free days wait for the owner's own press", () => {
  const ready = c({}, { trialEndsAt: null });
  assert.equal(isOn(ready), false); assert.equal(readyToTurnOn(ready), true); assert.equal(access(ready, T0 + 90 * DAY).open, false);
  assert.equal(readyToTurnOn(c()), false, "it can't be pressed twice"); assert.equal(readyToTurnOn(c({}, { trialEndsAt: null, held: true })), false);
  assert.deepEqual(dueMails(ready, T0 + 2 * DAY).map((x) => x.kind), []); assert.equal(dueMails(ready, T0 + 4 * DAY)[0].kind, "ready1"); assert.ok(dueMails(ready, T0 + 11 * DAY).some((x) => x.kind === "ready2"));
});
test("the promise of 2 working days", () => {
  const at = (s: string) => Date.parse(`${s}+05:30`), day = (s: string) => new Date(dueAfter(at(s)) + 330 * 60_000).toISOString().slice(0, 10);
  assert.equal(day("2026-12-28T09:00:00"), "2026-12-30", "Monday to Wednesday"); assert.equal(day("2026-12-31T23:00:00"), "2027-01-04", "Thursday night to Monday");
  assert.equal(day("2027-01-22T10:00:00"), "2027-01-27", "Friday, over a weekend and Republic Day on Tuesday");
  const due = dueAfter(at("2026-12-28T09:00:00"));
  assert.equal(standing(due, at("2026-12-29T12:00:00")), "ok"); assert.equal(standing(due, at("2026-12-30T09:00:00")), "today"); assert.equal(standing(due, at("2026-12-31T09:00:00")), "late");
  assert.equal(dueMails(c({}, { live: null, approvedAt: null, trialEndsAt: null, status: "review", dueBy: due }), at("2026-12-30T09:00:00"))[0].kind, "dueToday");
});

test("a second failure, a paid month after the first, gets its own days of patience", () => {
  const paid = { ...emptyBill(), sub: "s", status: "authenticated" as const, startAt: END, failedAt: END - 30 * DAY, paidUntil: END };
  const b = applyEvent(paid, { type: "subscription.pending", sub: "s" }, END + 1000);
  assert.equal(b.failedAt, END + 1000);
  assert.equal(applyEvent(b, { type: "subscription.pending", sub: "s" }, END + DAY).failedAt, END + 1000, "the same failure keeps its first day");
});
