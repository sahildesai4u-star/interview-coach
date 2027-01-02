import { standing } from "./workdays.ts";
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

/** The clinic has turned its approved site on. The free days run from that moment. */
export const isOn = (c: Pick<Clinic, "live" | "approvedAt" | "trialEndsAt">) => Boolean(c.live && c.approvedAt && c.trialEndsAt);
/** Approved, and waiting only for the clinic to press the button. */
export const readyToTurnOn = (c: Pick<Clinic, "live" | "approvedAt" | "trialEndsAt" | "held" | "status">) => Boolean(c.live && c.approvedAt && !c.trialEndsAt && !c.held && c.status !== "declined");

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
    // Someone who comes back after a break has old paid days, so the wait counts from the newest of these days.
    const until = Math.max(b.paidUntil ?? 0, b.startAt ?? 0, b.since ?? 0, c.trialEndsAt) + SETTLE;
    return now < until ? { open: true, why: "waiting", until } : { open: false, why: "paused", until: null };
  }
  return paid ? { open: true, why: "ending", until: b.paidUntil } : { open: false, why: "paused", until: null };
}

/** True while Autopay will take the next payment by itself. */
export const autopayOn = (b: Bill) => !b.stopping && (b.status === "authenticated" || b.status === "active" || b.status === "pending");

/** The last moment the site stays open without another payment, or null when that is over. */
export const openUntil = (c: Pick<Clinic, "bill" | "trialEndsAt">, now: number) => { const t = Math.max(c.bill.paidUntil ?? 0, c.trialEndsAt ?? 0); return t > now ? t : null; };

/** Puts a subscription on the list of those still to be closed. */
export const toClose = (b: Bill, ...subs: string[]): Bill => { const old = [...new Set([...(b.old ?? []), ...subs])].filter(Boolean); return old.length === (b.old ?? []).length ? b : { ...b, old }; };
/** The window that was opened to replace a failing Autopay has been approved: it takes over, and the old one has to be closed. */
export function takeNext(bill: Bill): Bill {
  if (!bill.next) return bill;
  const { next, ...b } = bill;
  return toClose({ ...b, ...next, status: "created", stopping: false, failedAt: null, since: null, old: (b.old ?? []).filter((x) => x !== next.sub) }, b.sub);
}

export type SubEvent = {
  type: string;
  sub: string;
  /** When Razorpay wrote the notice. Notices can arrive late and in any order. */
  at?: number;
  payment?: { id: string; inr: number; /** When it was taken, if that isn't now. */ at?: number };
  /** End of the paid month, from Razorpay. */
  currentEnd?: number | null;
};

/** Applies one message from Razorpay. Sending the same message twice changes nothing the second time. */
export function applyEvent(bill: Bill, e: SubEvent, now: number): Bill {
  if (e.sub !== bill.sub) return bill;
  const b: Bill = { ...bill, charges: [...bill.charges] };
  const over = b.status === "cancelled" || b.status === "completed";
  // Older than the newest notice that counted: it says how things stood before, not how they stand.
  const late = e.at !== undefined && b.newsAt !== undefined && e.at < b.newsAt;
  if (e.at !== undefined && !late) b.newsAt = e.at;
  switch (e.type) {
    case "subscription.authenticated":
      if (b.status !== "none" && b.status !== "created") return bill;
      b.status = "authenticated";
      b.since = now;
      return b;
    case "subscription.activated":
    case "subscription.resumed":
      if (over || late || b.status === "active") return bill;
      b.status = "active";
      b.since ??= now;
      return b;
    case "subscription.charged": {
      if (!e.payment || b.charges.some((c) => c.id === e.payment!.id)) return bill;
      b.charges = [{ at: e.payment.at ?? now, inr: e.payment.inr, id: e.payment.id }, ...b.charges].sort((x, y) => y.at - x.at).slice(0, 60);
      const from = b.paidUntil ?? b.startAt ?? now;
      const next = e.currentEnd && e.currentEnd > now ? e.currentEnd : addMonth(from > now - GRACE - SETTLE ? from : now);
      b.paidUntil = Math.max(b.paidUntil ?? 0, next);
      if (late) return b;
      b.failedAt = null;
      if (!over) b.status = "active";
      // The bank's own next try worked, so a window that was opened to replace this Autopay isn't needed and must not charge as well.
      if (b.next) { const { next, ...rest } = b; return toClose(rest, next.sub); }
      return b;
    }
    case "subscription.pending":
    case "subscription.halted":
      if (over || late) return bill;
      b.status = e.type === "subscription.halted" ? "halted" : b.status === "halted" ? "halted" : "pending";
      // A failure from before the last paid month is an old one. The days of patience count from this failure, not from that.
      if (b.failedAt === null || (b.paidUntil !== null && b.failedAt < b.paidUntil)) b.failedAt = now;
      return b;
    case "subscription.cancelled":
      b.status = "cancelled";
      return b;
    case "subscription.completed":
      b.status = "completed";
      return b;
    case "subscription.paused":
      if (over || late) return bill;
      b.status = "paused";
      return b;
    default:
      return bill;
  }
}

export type Mail = { key: string; kind: "trial5" | "trial1" | "paused" | "failed" | "halted" | "ready1" | "ready2" | "dueToday" | "late" };
/** Reminder emails that are due now and haven't gone yet. */
export function dueMails(c: Pick<Clinic, "live" | "approvedAt" | "held" | "trialEndsAt" | "bill" | "sent" | "status" | "dueBy">, now: number): Mail[] {
  const a = access(c, now);
  const out: Mail[] = [];
  const add = (kind: Mail["kind"], stamp: number | null) => { const key = `${kind}:${stamp ?? 0}`; if (!c.sent[key]) out.push({ key, kind }); };
  if (a.why === "trial" && !autopayOn(c.bill) && c.trialEndsAt) {
    const left = c.trialEndsAt - now;
    if (left <= 1.5 * DAY) add("trial1", c.trialEndsAt);
    else if (left <= 5 * DAY) add("trial5", c.trialEndsAt);
  }
  // An approved site that nobody has turned on: a reminder after 3 days and one after 10, then no more.
  if (readyToTurnOn(c) && c.approvedAt) {
    const days = (now - c.approvedAt) / DAY;
    if (days >= 10) add("ready2", c.approvedAt); else if (days >= 3) add("ready1", c.approvedAt);
  }
  // Proveo's own promise: a nudge on the morning of the last day, and one more once it has passed.
  if (c.status === "review" && c.dueBy) { const s = standing(c.dueBy, now); if (s === "today") add("dueToday", c.dueBy); else if (s === "late") add("late", c.dueBy); }
  // The bank tries again by itself at first. Once it has stopped, only the owner can put it right.
  if (a.why === "grace") add(c.bill.status === "halted" ? "halted" : "failed", c.bill.failedAt);
  if (a.why === "paused") add("paused", Math.max(c.bill.paidUntil ?? 0, c.trialEndsAt ?? 0));
  return out;
}
