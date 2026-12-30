import "server-only";
import crypto from "node:crypto";
import { DAY, SUPPORT, TEST, trySite } from "./config";
import { applyEvent, autopayOn, type SubEvent } from "./billing";
import { change, clock, load, remind, settings, tell } from "./clinics";
import { post } from "./mail";
import { strayPayment, toClinic, toProveo } from "./notices";
import { create, read, remove, update } from "./store";
import { newId, same } from "./session";
import type { Clinic } from "./types";

// Autopay through Razorpay Subscriptions: one monthly plan per price, and one subscription per clinic whose first charge
// waits until the free days are over (start_at). Without Razorpay test keys, a test copy uses a practice bank that sends
// the very same signed messages, so everything after the bank's answer is the real code.

const KEY = (process.env.RAZORPAY_KEY_ID || "").trim(), SECRET = (process.env.RAZORPAY_KEY_SECRET || "").trim();
const HOOK = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
const LIVE_KEY = KEY.startsWith("rzp_live_");
/** Real money needs two separate decisions: live keys, and this switch. */
const LIVE_OK = process.env.CLINICS_REAL_PAYMENTS === "yes" && (process.env.PLACE || process.env.VERCEL_ENV) === "production";
export const mode = (): "razorpay" | "practice" | "off" => (KEY && SECRET && (!LIVE_KEY || LIVE_OK) ? "razorpay" : TEST ? "practice" : "off");
export const testPayments = () => mode() !== "razorpay" || !LIVE_KEY;
/** What one business meets. With test keys on the public site only Proveo's own test businesses can try Autopay. */
export const modeFor = (id: string) => (mode() === "razorpay" && testPayments() && !TEST && !trySite(id) ? "off" : mode());

async function rzp<T>(path: string, body?: unknown, method = body ? "POST" : "GET", again = 2): Promise<T> {
  const r = await fetch(`https://api.razorpay.com/v1${path}`, {
    method, headers: { "Content-Type": "application/json", Authorization: `Basic ${Buffer.from(`${KEY}:${SECRET}`).toString("base64")}` },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000),
  });
  // Our host's addresses are shared, so Razorpay now and then says "too many requests". Nothing was done then, and asking again is safe.
  if (r.status === 429 && again) { await new Promise((ok) => setTimeout(ok, (3 - again) * 900 + Math.random() * 400)); return rzp<T>(path, body, method, again - 1); }
  const data = (await r.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!r.ok) { console.error("Razorpay", r.status, path.replace(/sub_\w+/, "sub"), data.error?.description?.slice(0, 200)); throw new Error("Razorpay refused"); }
  return data;
}

/** One Razorpay plan for each price, made the first time that price is used. */
async function planFor(inr: number) {
  const k = `plan/${KEY.slice(0, 14)}-${inr}`;
  const had = await read<{ id: string }>(k);
  if (had) return had.data.id;
  const p = await rzp<{ id: string }>("/plans", { period: "monthly", interval: 1, item: { name: "Proveo website", amount: inr * 100, currency: "INR" } });
  await create(k, { id: p.id });
  return p.id;
}

export type Start = { kind: "razorpay"; key: string; sub: string } | { kind: "practice"; url: string };
/** Starts Autopay. During the free days nothing is charged until they end; afterwards the first charge is taken at once. */
export async function startAutopay(c: Clinic): Promise<Start | { error: string }> {
  const m = modeFor(c.id);
  if (m === "off") return { error: "Autopay isn't switched on yet. Your site and your free days are not affected." };
  if (!c.approvedAt) return { error: "You can turn on Autopay once your site is approved and on." };
  // The first payment waits for the end of the free days, and those start when the site is turned on.
  if (!c.trialEndsAt) return { error: "Turn your site on first. Your free days start then, and Autopay can follow any time." };
  if (autopayOn(c.bill) && c.bill.status !== "pending") return { error: "Autopay is already on." };
  const { priceInr } = await settings(), now = clock(c);
  // Someone who stops and comes back keeps the days already paid for.
  const from = Math.max(c.trialEndsAt, c.bill.paidUntil ?? 0);
  const startAt = from > now + 15 * 60_000 ? from : null;
  const b = c.bill;
  const again = b.status === "created" && b.provider === m && b.priceInr === priceInr && b.startAt === startAt;
  let sub = b.sub;
  if (!again) {
    if (m === "practice") sub = `practice_${newId()}`;
    else {
      try {
        const s = await rzp<{ id: string }>("/subscriptions", { plan_id: await planFor(priceInr), total_count: 120, quantity: 1, customer_notify: 1, ...(startAt ? { start_at: Math.floor(startAt / 1000) } : {}), notes: { app: "clinics", clinic: c.id } });
        sub = s.id;
      } catch { return { error: "Autopay couldn't start just now. Please try again in a few minutes. Your site is not affected." }; }
    }
    const old = b;
    const saved = await change(c.id, (x) => (x.bill.sub !== old.sub ? null : { ...x, bill: { ...x.bill, provider: m, sub, status: "created", priceInr, startAt, stopping: false } }));
    if (!saved) return { error: "Your plan changed in another window. Please reload this page." };
    // A mandate that failed is closed, so the clinic can never be charged by both.
    if (old.provider === "razorpay" && old.sub && ["pending", "halted", "paused"].includes(old.status)) await rzp(`/subscriptions/${old.sub}/cancel`, { cancel_at_cycle_end: 0 }).catch(() => null);
  }
  return m === "practice" ? { kind: "practice", url: `/practice/${c.id}` } : { kind: "razorpay", key: KEY, sub };
}

/** Stops Autopay. The site stays open until the end of what is paid, or of the free days. */
export async function stopAutopay(c: Clinic): Promise<string | null> {
  const b = c.bill;
  if (!["authenticated", "active", "pending", "halted", "paused"].includes(b.status)) return "Autopay is already off.";
  if (b.provider === "razorpay") {
    try { await rzp(`/subscriptions/${b.sub}/cancel`, { cancel_at_cycle_end: 0 }); }
    catch {
      // Razorpay also refuses when it is closed already, for example from the UPI app. Then it is off, whatever our record says.
      const s = await rzp<{ status: string }>(`/subscriptions/${b.sub}`).catch(() => null);
      if (!s || !["cancelled", "completed", "expired"].includes(s.status)) return "Razorpay didn't answer, so Autopay is still on. Please try again.";
    }
  }
  await handle({ type: "subscription.cancelled", sub: b.sub }, c.id);
  return null;
}

// ---------- messages from the bank ----------

type Hook = { event?: string; payload?: { subscription?: { entity?: { id?: string; current_end?: number | null; notes?: { app?: string; clinic?: string } } }; payment?: { entity?: { id?: string; amount?: number } } } };

/** Checks the signature, then applies the message. Returns the HTTP status for the sender: anything but 200 means "send it again". */
export async function receive(raw: string, signature: string, eventId: string): Promise<number> {
  const secret = HOOK || (mode() === "practice" ? practiceSecret() : "");
  if (!secret) return 503;
  if (!same(crypto.createHmac("sha256", secret).update(raw).digest("hex"), signature)) return 400;
  let h: Hook;
  try { h = JSON.parse(raw) as Hook; } catch { return 400; }
  const s = h.payload?.subscription?.entity, p = h.payload?.payment?.entity;
  // Only the kind of notice and whether it is ours, to find out later what came and what didn't.
  console.log("Razorpay notice", String(h.event).slice(0, 40), s?.notes?.app === "clinics" ? "ours" : "other", p?.id ? "with a payment" : "no payment");
  if (h.event && s?.notes?.app === "clinics-check") await create(HEARD, { at: Date.now(), event: h.event });
  // The same Razorpay account also takes Proveo's other payments. Only ours carry this note.
  if (!h.event || !s?.id || s.notes?.app !== "clinics" || !s.notes.clinic) return 200;
  if (eventId && !/^[\w-]{6,80}$/.test(eventId)) return 400;
  const ok = await handle({ type: h.event, sub: s.id, currentEnd: s.current_end ? s.current_end * 1000 : null, ...(p?.id ? { payment: { id: p.id, inr: Math.round((p.amount || 0) / 100) } } : {}) }, s.notes.clinic);
  return ok ? 200 : 500;
}

const SAYS: Record<string, string> = {
  "subscription.authenticated": "Autopay turned on", "subscription.activated": "Autopay is running", "subscription.charged": "Payment received", "subscription.pending": "Payment failed, the bank will try again",
  "subscription.halted": "Payment failed after all tries", "subscription.cancelled": "Autopay stopped", "subscription.completed": "Autopay finished", "subscription.paused": "Autopay paused in the UPI app", "subscription.resumed": "Autopay resumed",
};
async function handle(e: SubEvent, clinicId: string) {
  let before: Clinic | null = null, stray = false;
  const c = await change(clinicId, (x) => {
    before = x;
    // The clinic may have opened checkout twice and approved the first window: take the one that was approved.
    const unsettled = x.bill.status === "created" || x.bill.status === "none";
    const base = e.sub !== x.bill.sub && unsettled && ["subscription.authenticated", "subscription.charged"].includes(e.type) ? { ...x.bill, sub: e.sub } : x.bill;
    stray = e.sub !== base.sub;
    const bill = applyEvent(base, e, clock(x));
    if (bill === x.bill) return null;
    return { ...x, bill, log: [{ at: clock(x), what: `${SAYS[e.type] || "Plan updated"}${e.type === "subscription.charged" && e.payment ? `, ₹${e.payment.inr.toLocaleString("en-IN")}` : ""}` }, ...x.log].slice(0, 80) };
  }).catch(() => undefined);
  if (c === undefined) return false;
  // The site was deleted while its checkout was still open somewhere: Proveo is told, once for each kind of news.
  if (!before && ["subscription.authenticated", "subscription.charged"].includes(e.type)) {
    const charged = e.type === "subscription.charged";
    if (await create(`alert/pay-${e.sub.replace(/[^\w-]/g, "").slice(0, 60)}${charged ? "-charged" : ""}`, { at: Date.now() }).catch(() => false)) await post(strayPayment(e.sub, charged), SUPPORT).catch(() => null);
    return true;
  }
  // A second mandate approved by mistake would charge the clinic twice, so it is closed.
  if (stray && before && e.type === "subscription.authenticated" && mode() === "razorpay") await rzp(`/subscriptions/${e.sub}/cancel`, { cancel_at_cycle_end: 0 }).catch(() => console.error("A second mandate could not be closed"));
  if (c && before) {
    const was = before as Clinic;
    if (e.type === "subscription.charged" && c.bill.charges.length > was.bill.charges.length) tell(c, toClinic.paid(c, e.payment!.inr));
    // When the first payment is taken at once, Razorpay's notices arrive together and in any order. Whichever comes first says that Autopay is on.
    if (["none", "created"].includes(was.bill.status) && autopayOn(c.bill)) tell(c, toClinic.autopayOn(c, c.bill.startAt ?? clock(c)));
    if (e.type === "subscription.cancelled" && was.bill.status !== "cancelled") { tell(c, toClinic.autopayOff(c)); tell(c, toProveo.stopped(c)); }
    // A payment that didn't go through is said at once, not with the next morning's reminders. Each failure is written about only once.
    if (e.type === "subscription.pending" || e.type === "subscription.halted") await remind(c).catch(() => console.error("The email about a failed payment waits for the daily job"));
  }
  return true;
}

/**
 * After Razorpay's window closes: makes sure of the approval, so the clinic doesn't have to wait for the message. Its signature is checked first.
 * Where that doesn't settle it, Razorpay itself is asked how the subscription stands, which no browser can make up.
 */
export async function confirm(c: Clinic, r: { payment: string; signature: string }) {
  if (autopayOn(c.bill)) return true;
  const sub = c.bill.sub;
  if (!sub || c.bill.provider !== "razorpay" || mode() !== "razorpay") return false;
  if (!same(crypto.createHmac("sha256", SECRET).update(`${r.payment}|${sub}`).digest("hex"), r.signature)) {
    const s = await rzp<{ status: string }>(`/subscriptions/${sub}`).catch(() => null);
    console.error("Autopay approval: the signature didn't fit, and Razorpay says", s?.status ?? "nothing");
    if (!s || !["authenticated", "active"].includes(s.status)) return false;
  }
  return handle({ type: "subscription.authenticated", sub }, c.id);
}

/** Asks Razorpay where a subscription stands, in case a message was lost. Run daily. */
export async function reconcile(c: Clinic) {
  if (c.bill.provider !== "razorpay" || mode() !== "razorpay" || !["authenticated", "active", "pending"].includes(c.bill.status)) return;
  const s = await rzp<{ status: string; current_end: number | null }>(`/subscriptions/${c.bill.sub}`).catch(() => null);
  if (!s) return;
  if (["cancelled", "halted", "completed", "paused", "pending"].includes(s.status) && s.status !== c.bill.status) await handle({ type: `subscription.${s.status}`, sub: c.bill.sub }, c.id);
  if (s.status === "active" && s.current_end && s.current_end * 1000 > (c.bill.paidUntil ?? 0) + DAY) {
    const inv = await rzp<{ items: { payment_id?: string; amount_paid?: number; status: string }[] }>(`/invoices?subscription_id=${c.bill.sub}`).catch(() => null);
    const paid = inv?.items.find((i) => i.status === "paid" && i.payment_id && !c.bill.charges.some((x) => x.id === i.payment_id));
    if (paid) await handle({ type: "subscription.charged", sub: c.bill.sub, currentEnd: s.current_end * 1000, payment: { id: paid.payment_id!, inr: Math.round((paid.amount_paid || 0) / 100) } }, c.id);
  }
}

// ---------- does the connection work? ----------

const CHECKED = `check/razorpay-${KEY.slice(0, 14)}`, HEARD = `${CHECKED}-heard`;
/**
 * Once for each key, live ones too: makes a subscription that belongs to nobody, so nobody can be charged, and closes it again. Razorpay then writes to us about it,
 * which shows that the webhook's secret is the same on both sides. Says nothing that would help a stranger.
 */
export async function bankCheck() {
  if (mode() !== "razorpay") return { payments: mode() };
  const had = await read<{ said: string }>(CHECKED);
  let said = had?.data.said ?? "";
  if (!had && (await create(CHECKED, { said: "started" }))) {
    said = "keys refused";
    try {
      const s = await rzp<{ id: string }>("/subscriptions", { plan_id: await planFor((await settings()).priceInr), total_count: 120, quantity: 1, customer_notify: 0, notes: { app: "clinics-check" } });
      said = "keys work";
      await rzp(`/subscriptions/${s.id}/cancel`, { cancel_at_cycle_end: 0 });
      said = "keys work, closing works";
    } catch (e) { console.error("Autopay check", said, (e as Error).message); }
    // Refused keys can be tried again after the next release.
    if (said === "keys refused") await remove(CHECKED); else await update(CHECKED, () => ({ said }));
  }
  return { payments: testPayments() ? "test" : "live", said, notices: !HOOK ? "no secret" : (await read(HEARD)) ? "heard" : "none yet" };
}

// ---------- the practice bank (test copies only) ----------

const practiceSecret = () => crypto.createHash("sha256").update(`practice:${process.env.BLOB_READ_WRITE_TOKEN || "local"}`).digest("hex");
export async function practice(id: string, event: "authenticated" | "charged" | "pending" | "halted" | "cancelled") {
  const c = await load(id);
  if (!TEST || mode() !== "practice" || !c) return false;
  const pay = event === "charged" ? { payment: { entity: { id: `pay_practice_${newId().slice(0, 12)}`, amount: c.bill.priceInr * 100 } } } : {};
  const raw = JSON.stringify({ event: `subscription.${event}`, payload: { subscription: { entity: { id: c.bill.sub, notes: { app: "clinics", clinic: id } } }, ...pay } } satisfies Hook);
  return (await receive(raw, crypto.createHmac("sha256", practiceSecret()).update(raw).digest("hex"), `practice-${newId()}`)) === 200;
}
/** Moves a test clinic's clock, and lets the practice bank take any charge that falls due on the way. */
export async function travel(id: string, days: number) {
  if (!TEST) return null;
  const at = (to: number) => change(id, (x) => ({ ...x, shift: Math.max(0, to - Date.now()) }));
  let c = await load(id);
  if (!c) return null;
  const target = clock(c) + days * DAY;
  // Stops at each due date on the way, as a real bank would.
  for (let i = 0; i < 14; i++) {
    const b: Clinic["bill"] = c!.bill, due = b.paidUntil ?? Math.max(b.startAt ?? 0, c!.trialEndsAt ?? 0);
    if (b.provider !== "practice" || !["authenticated", "active"].includes(b.status) || due > target || due < clock(c!) - DAY) break;
    await at(due + 60_000);
    if (!(await practice(id, "charged"))) break;
    c = await load(id);
  }
  return at(target);
}
