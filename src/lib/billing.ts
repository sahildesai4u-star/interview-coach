import type { Bill, Clinic } from "./types.ts";

// What a clinic's plan means for its site. No database, no clock of its own: every rule can be tested by itself.
const DAY = 86_400_000;
export const GRACE = 7 * DAY;
/** Banks can take a while to answer on the day of a charge, so the site waits this long for news before pausing. */
export const SETTLE = 4 * DAY;

export const emptyBill = (): Bill => ({ provider: "", sub: "", status: "none", priceInr: 0, startAt: null, paidUntil: null, failedAt: null, charges: [] });

/** The same day next month, or that month's last day (31 January is followed by 28 February). */
export function addMonth(ms: number) {
  const d = new Date(ms);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.getTime();
}

export type Access = { open: boolean; why: "hidden" | "held" | "trial" | "paid" | "waiting" | "grace" | "ending" | "paused"; until: number | null };

/** Whether the public can see a clinic's site at this moment, and why. */
export function access(c: Pick<Clinic, "live" | "approvedAt" | "held" | "trialEndsAt" | "bill">, now: number): Access {
  if (!c.live || !c.approvedAt || !c.trialEndsAt) return { open: false, why: "hidden", until: null };
  if (c.held) return { open: false, why: "held", until: null };
  if (now < c.trialEndsAt) return { open: true, why: "trial", until: c.trialEndsAt };
  const b = c.bill;
  const paid = b.paidUntil !== null && now < b.paidUntil;
  if (b.status === "pending" || b.status === "halted") {
    const until = Math.max((b.failedAt ?? now) + GRACE, b.paidUntil ?? 0);
    return now < until ? { open: true, why: "grace", until } : { open: false, why: "paused", until: null };
  }
  if (b.status === "authenticated" || b.status === "active") {
    if (paid) return { open: true, why: b.stopping ? "ending" : "paid", until: b.paidUntil };
    if (b.stopping) return { open: false, why: "paused", until: null };
    const until = (b.paidUntil ?? Math.max(b.startAt ?? 0, c.trialEndsAt)) + SETTLE;
    return now < until ? { open: true, why: "waiting", until } : { open: false, why: "paused", until: null };
  }
  return paid ? { open: true, why: "ending", until: b.paidUntil } : { open: false, why: "paused", until: null };
}

/** True while Autopay will take the next payment by itself. */
export const autopayOn = (b: Bill) => !b.stopping && (b.status === "authenticated" || b.status === "active" || b.status === "pending");

export type SubEvent = {
  type: string;
  sub: string;
  payment?: { id: string; inr: number };
  /** End of the paid month, from Razorpay. */
  currentEnd?: number | null;
};

/** Applies one message from Razorpay. Sending the same message twice changes nothing the second time. */
export function applyEvent(bill: Bill, e: SubEvent, now: number): Bill {
  if (e.sub !== bill.sub) return bill;
  const b: Bill = { ...bill, charges: [...bill.charges] };
  const over = b.status === "cancelled" || b.status === "completed";
  switch (e.type) {
    case "subscription.authenticated":
      if (b.status === "none" || b.status === "created") b.status = "authenticated";
      return b;
    case "subscription.activated":
    case "subscription.resumed":
      if (!over) b.status = "active";
      return b;
    case "subscription.charged": {
      if (!e.payment || b.charges.some((c) => c.id === e.payment!.id)) return bill;
      b.charges = [{ at: now, inr: e.payment.inr, id: e.payment.id }, ...b.charges].slice(0, 60);
      const from = b.paidUntil ?? b.startAt ?? now;
      const next = e.currentEnd && e.currentEnd > now ? e.currentEnd : addMonth(from > now - GRACE - SETTLE ? from : now);
      b.paidUntil = Math.max(b.paidUntil ?? 0, next);
      b.failedAt = null;
      if (!over) b.status = "active";
      return b;
    }
    case "subscription.pending":
    case "subscription.halted":
      if (over) return bill;
      b.status = e.type === "subscription.halted" ? "halted" : b.status === "halted" ? "halted" : "pending";
      b.failedAt ??= now;
      return b;
    case "subscription.cancelled":
      b.status = "cancelled";
      return b;
    case "subscription.completed":
      b.status = "completed";
      return b;
    case "subscription.paused":
      if (!over) b.status = "paused";
      return b;
    default:
      return bill;
  }
}

export type Mail = { key: string; kind: "trial5" | "trial1" | "paused" | "failed" };
/** Reminder emails that are due now and haven't gone yet. */
export function dueMails(c: Pick<Clinic, "live" | "approvedAt" | "held" | "trialEndsAt" | "bill" | "sent">, now: number): Mail[] {
  const a = access(c, now);
  const out: Mail[] = [];
  const add = (kind: Mail["kind"], stamp: number | null) => { const key = `${kind}:${stamp ?? 0}`; if (!c.sent[key]) out.push({ key, kind }); };
  if (a.why === "trial" && !autopayOn(c.bill) && c.trialEndsAt) {
    const left = c.trialEndsAt - now;
    if (left <= 1.5 * DAY) add("trial1", c.trialEndsAt);
    else if (left <= 5 * DAY) add("trial5", c.trialEndsAt);
  }
  if (a.why === "grace") add("failed", c.bill.failedAt);
  if (a.why === "paused") add("paused", c.bill.paidUntil ?? c.trialEndsAt);
  return out;
}
