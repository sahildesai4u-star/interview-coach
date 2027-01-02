import "server-only";
import crypto from "node:crypto";
import { DAY, SUPPORT, TEST, trySite } from "./config";
import { access, applyEvent, autopayOn, openUntil, takeNext, toClose, type SubEvent } from "./billing";
import { change, clock, later, load, remind, settings, tell } from "./clinics";
import { post } from "./mail";
import { strayPayment, toClinic, toProveo } from "./notices";
import { create, read, remove, update } from "./store";
import { newId, same } from "./session";
import type { Bill, Clinic } from "./types";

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
  if (!r.ok) { console.error("Razorpay", r.status, path.replace(/sub_\w+/, "sub"), data.error?.description?.slice(0, 200)); throw new Error(`Razorpay refused: ${data.error?.description?.slice(0, 200) ?? r.status}`); }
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

// ---------- closing what was replaced ----------

const OVER = ["cancelled", "completed", "expired"], APPROVED = ["authenticated", "active", "pending", "halted", "paused"];
const ask = (sub: string) => rzp<{ status: string }>(`/subscriptions/${sub}`);
/** Closes one subscription for good. True only when it is certain that it can't charge any more. */
async function close(sub: string): Promise<boolean> {
  if (!sub || sub.startsWith("practice_")) return true;
  if (!KEY || !SECRET) return false;
  try { await rzp(`/subscriptions/${sub}/cancel`, { cancel_at_cycle_end: 0 }); return true; }
  catch {
    // Razorpay also refuses when it is closed already, for example from the UPI app. One made with other keys isn't there at all.
    try { return OVER.includes((await ask(sub)).status); } catch (e) { return /does not exist/i.test((e as Error).message); }
  }
}
/** Closes every subscription that this site has replaced. What Razorpay refuses stays on the list, and the daily job and every later notice try it again. */
export async function shut(c: Clinic): Promise<boolean> {
  const done: string[] = [], all = c.bill.old ?? [];
  for (const sub of all) if (await close(sub)) done.push(sub);
  if (done.length) await change(c.id, (x) => (x.bill.old?.some((y) => done.includes(y)) ? { ...x, bill: { ...x.bill, old: x.bill.old.filter((y) => !done.includes(y)) } } : null));
  return done.length === all.length;
}
/** The same after the answer has gone out, with two more tries. If Razorpay still refuses, a person at Proveo is told at once, because the old one can charge as well. */
function shutSoon(id: string) {
  later(async () => {
    for (const wait of [0, 1500, 4000]) {
      if (wait) await new Promise((ok) => setTimeout(ok, wait));
      const c = await load(id);
      if (!c || (await shut(c))) return;
    }
    await warn(id);
  });
}
/** One email for each Autopay that stays open. */
async function warn(id: string) {
  for (const sub of (await load(id))?.bill.old ?? []) {
    let first = false;
    const c = await change(id, (x) => { first = !x.sent[`open:${sub}`]; return first ? { ...x, sent: { ...x.sent, [`open:${sub}`]: clock(x) } } : null; });
    if (c && first) tell(c, toProveo.stillOpen(c, sub));
  }
}

/** The payment window that is open and not approved yet, as far as we know. */
const windowOf = (b: Bill) => b.next ?? (b.status === "created" ? b : null);
/**
 * Before anything is started, stopped or deleted: was the open window approved without us hearing of it? Razorpay knows.
 * Returns the site as it stands then, or null when Razorpay doesn't answer.
 */
async function caughtUp(c: Clinic): Promise<{ c: Clinic; fresh: boolean } | null> {
  const w = windowOf(c.bill);
  if (!w || w.provider !== "razorpay" || mode() !== "razorpay") return { c, fresh: Boolean(w) };
  const at = seen();
  let status = "";
  try { status = (await ask(w.sub)).status; } catch (e) { if (!/does not exist/i.test((e as Error).message)) return null; }
  if (!APPROVED.includes(status)) return { c, fresh: status === "created" };
  await handle({ type: "subscription.authenticated", sub: w.sub, at }, c.id);
  const now = await load(c.id);
  if (now) await reconcile(now);
  return { c: (await load(c.id)) ?? c, fresh: false };
}

export type Start = { kind: "razorpay"; key: string; sub: string } | { kind: "practice"; url: string };
/** Starts Autopay. During the free days nothing is charged until they end; afterwards the first charge is taken at once. */
export async function startAutopay(was: Clinic): Promise<Start | { error: string }> {
  const m = modeFor(was.id);
  if (m === "off") return { error: "Autopay isn't switched on yet. Your site and your free days are not affected." };
  if (!was.approvedAt) return { error: "You can turn on Autopay once your site is approved and on." };
  if (was.held) return { error: `Proveo has switched this site off. Please write to ${SUPPORT} first.` };
  // The first payment waits for the end of the free days, and those start when the site is turned on.
  if (!was.trialEndsAt) return { error: "Turn your site on first. Your free days start then, and Autopay can follow any time." };
  const busy = { error: "Autopay couldn't start just now. Please try again in a few minutes. Your site is not affected." }, now0 = await caughtUp(was);
  if (!now0) return busy;
  let { c, fresh } = now0;
  const shutNow = () => access(c, clock(c)).why === "paused", running = () => autopayOn(c.bill) && c.bill.status !== "pending";
  // Autopay on and the site paused: a payment was given up on and the card changed later, for example. Razorpay is asked first whether money came in.
  if (running() && shutNow()) { await reconcile(c); c = (await load(c.id)) ?? c; fresh = false; }
  if (running() && !shutNow()) return { error: "Autopay is already on. Please reload this page." };
  const b = c.bill, { priceInr } = await settings(), now = clock(c);
  // Someone who stops and comes back keeps the days already paid for.
  const from = Math.max(c.trialEndsAt ?? 0, b.paidUntil ?? 0);
  const startAt = from > now + 15 * 60_000 ? from : null;
  const open = windowOf(b);
  let sub = open?.sub ?? "";
  if (!open || !fresh || open.provider !== m || open.priceInr !== priceInr || open.startAt !== startAt) {
    if (m === "practice") sub = `practice_${newId()}`;
    else {
      try {
        const s = await rzp<{ id: string }>("/subscriptions", { plan_id: await planFor(priceInr), total_count: 120, quantity: 1, customer_notify: 1, ...(startAt ? { start_at: Math.floor(startAt / 1000) } : {}), notes: { app: "clinics", clinic: c.id } });
        sub = s.id;
      } catch { return busy; }
    }
    const made = { provider: m, sub, priceInr, startAt };
    const saved = await change(c.id, (x) => {
      const y = x.bill;
      if (y.sub !== b.sub || y.status !== b.status || y.next?.sub !== b.next?.sub) return null;
      // An Autopay whose payment failed goes on counting, with its 7 open days and the bank's next tries, until the new one is approved.
      if (APPROVED.includes(y.status)) return { ...x, bill: toClose({ ...y, next: made }, y.next?.sub ?? "") };
      const { next: _, ...rest } = y;
      return { ...x, bill: toClose({ ...rest, ...made, status: "created", since: null, stopping: false }, y.status === "created" ? y.sub : "") };
    });
    if (!saved) { if (m === "razorpay") later(() => close(sub)); return { error: "Your plan changed in another window. Please reload this page." }; }
    // The window that this one replaces could still be approved, at its old price or day.
    if (saved.bill.old?.length) shutSoon(c.id);
  }
  return m === "practice" ? { kind: "practice", url: `/practice/${c.id}` } : { kind: "razorpay", key: KEY, sub };
}

const SILENT = "Razorpay didn't answer, so Autopay is still on. Please try again.";
/** Stops Autopay. The site stays open until the end of what is paid, or of the free days. */
export async function stopAutopay(was: Clinic, deleting = false): Promise<string | null> {
  const r = await caughtUp(was);
  if (!r) return SILENT;
  const c = r.c, b = c.bill, on = APPROVED.includes(b.status);
  if (on && b.provider === "razorpay" && !(await close(b.sub))) return SILENT;
  // A window that is still open somewhere is closed as well, so nobody can approve it after this.
  if (windowOf(b)) await change(c.id, (x) => {
    const { next, ...y } = x.bill;
    return next ? { ...x, bill: toClose(y, next.sub) } : y.status === "created" ? { ...x, bill: toClose({ ...y, status: "none", sub: "", startAt: null }, y.sub) } : null;
  });
  if (on) await handle({ type: "subscription.cancelled", sub: b.sub }, c.id, deleting);
  if (!deleting) shutSoon(c.id);
  return on ? null : "Autopay is already off.";
}
/** Before a site is deleted: nothing may be left that could charge its owner. Returns what to say when that isn't certain. */
export async function endAutopay(c: Clinic): Promise<string | null> {
  const e = await stopAutopay(c, true), x = await load(c.id);
  if (e === SILENT || (x && !(await shut(x)))) return "Razorpay didn't answer, so we couldn't make sure that Autopay is closed. Nothing is deleted yet. Please try again in a few minutes.";
  return null;
}

// ---------- messages from the bank ----------

type Hook = { event?: string; created_at?: number; payload?: { subscription?: { entity?: { id?: string; current_end?: number | null; notes?: { app?: string; clinic?: string } } }; payment?: { entity?: { id?: string; amount?: number } } } };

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
  const ok = await handle({ type: h.event, sub: s.id, ...(h.created_at ? { at: h.created_at * 1000 } : {}), currentEnd: s.current_end ? s.current_end * 1000 : null, ...(p?.id ? { payment: { id: p.id, inr: Math.round((p.amount || 0) / 100) } } : {}) }, s.notes.clinic);
  return ok ? 200 : 500;
}

const SAYS: Record<string, string> = {
  "subscription.authenticated": "Autopay turned on", "subscription.activated": "Autopay is running", "subscription.charged": "Payment received", "subscription.pending": "Payment failed, the bank will try again",
  "subscription.halted": "Payment failed after all tries", "subscription.cancelled": "Autopay stopped", "subscription.completed": "Autopay finished", "subscription.paused": "Autopay paused in the UPI app", "subscription.resumed": "Autopay resumed",
};
/** Our own look at Razorpay counts as news from a few seconds ago, so that a notice on its way isn't taken for an old one. */
const seen = () => Date.now() - 5000;
async function handle(e: SubEvent, clinicId: string, deleting = false) {
  let before: Clinic | null = null, twice = false;
  const starts = ["subscription.authenticated", "subscription.charged", "subscription.activated"].includes(e.type);
  const c = await change(clinicId, (x) => {
    before = x; twice = false;
    const b = x.bill, old = b.old ?? [];
    let base = b;
    if (e.sub !== b.sub) {
      if (b.next?.sub === e.sub && starts) base = takeNext(b);
      // The clinic may have opened checkout twice and approved the first window: take the one that was approved, unless its price or day no longer holds.
      else if (["created", "none"].includes(b.status) && !old.includes(e.sub) && ["subscription.authenticated", "subscription.charged"].includes(e.type)) base = { ...b, sub: e.sub };
    }
    if (e.sub !== base.sub) {
      // News about one that was replaced. Closed is good. Anything that shows it is alive puts it on the list of those to close.
      const over = ["subscription.cancelled", "subscription.completed"].includes(e.type), bill = over ? (old.includes(e.sub) ? { ...b, old: old.filter((y) => y !== e.sub) } : b) : b.next?.sub === e.sub ? b : toClose(b, e.sub), k = `twice:${e.payment?.id}`;
      twice = e.type === "subscription.charged" && Boolean(e.payment) && !x.sent[k] && !b.charges.some((y) => y.id === e.payment!.id);
      if (bill === b && !twice) return null;
      return { ...x, bill, ...(twice ? { sent: { ...x.sent, [k]: clock(x) }, log: [{ at: clock(x), what: `A payment of ₹${e.payment!.inr.toLocaleString("en-IN")} came in on an earlier Autopay. Proveo is looking into it` }, ...x.log].slice(0, 80) } : {}) };
    }
    const bill = applyEvent(base, e, clock(x));
    if (bill === b) return null;
    return { ...x, bill, log: [{ at: clock(x), what: `${SAYS[e.type] || "Plan updated"}${e.type === "subscription.charged" && e.payment ? `, ₹${e.payment.inr.toLocaleString("en-IN")}` : ""}` }, ...x.log].slice(0, 80) };
  }).catch(() => undefined);
  if (c === undefined) return false;
  // The site was deleted while its checkout was still open somewhere. It is closed at once, and Proveo is told, once for each kind of news.
  if (!before && starts) {
    const charged = e.type === "subscription.charged", closed = mode() === "razorpay" && (await close(e.sub));
    if (e.type === "subscription.activated") return true;
    if (await create(`alert/pay-${e.sub.replace(/[^\w-]/g, "").slice(0, 60)}${charged ? "-charged" : ""}`, { at: Date.now() }).catch(() => false)) await post(strayPayment(e.sub, charged, closed), SUPPORT).catch(() => null);
    return true;
  }
  if (c && before) {
    const was = before as Clinic, now = clock(c);
    if (twice) tell(c, toProveo.twice(c, e.sub, e.payment!.inr, e.payment!.id));
    if (c.bill.old?.length && !deleting) shutSoon(c.id);
    if (e.sub !== c.bill.sub) return true;
    if (e.type === "subscription.charged" && !was.bill.charges.some((x) => x.id === e.payment?.id)) tell(c, toClinic.paid(c, e.payment!.inr));
    // When the first payment is taken at once, Razorpay's notices arrive together and in any order. Whichever comes first says that Autopay is on.
    if ((["none", "created"].includes(was.bill.status) || was.bill.sub !== c.bill.sub) && autopayOn(c.bill)) tell(c, toClinic.autopayOn(c, c.bill.startAt ?? now));
    if (e.type === "subscription.cancelled" && was.bill.status !== "cancelled") { const until = deleting ? "deleted" : openUntil(c, now); tell(c, toClinic.autopayOff(c, until)); tell(c, toProveo.stopped(c, until)); }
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
  const w = windowOf(c.bill);
  if (!w) return autopayOn(c.bill);
  if (!w.sub || w.provider !== "razorpay" || mode() !== "razorpay") return false;
  if (!same(crypto.createHmac("sha256", SECRET).update(`${r.payment}|${w.sub}`).digest("hex"), r.signature)) {
    const s = await ask(w.sub).catch(() => null);
    console.error("Autopay approval: the signature didn't fit, and Razorpay says", s?.status ?? "nothing");
    if (!s || !["authenticated", "active"].includes(s.status)) return false;
  }
  return handle({ type: "subscription.authenticated", sub: w.sub }, c.id);
}

type Invoice = { payment_id?: string; amount_paid?: number; status: string; paid_at?: number | null; billing_end?: number | null };
/** Asks Razorpay where a site's subscriptions stand, in case a message was lost. Run daily, and before anything that depends on it. */
export async function reconcile(c: Clinic) {
  if (mode() !== "razorpay") return;
  if (c.bill.old?.length && !(await shut(c))) await warn(c.id);
  // A window that was approved in the UPI app after the browser was closed, with its notice lost.
  const w = windowOf(c.bill);
  if (w?.provider === "razorpay" && w.sub) {
    const at = seen(), s = await ask(w.sub).catch(() => null);
    if (s && APPROVED.includes(s.status)) await handle({ type: "subscription.authenticated", sub: w.sub, at }, c.id);
  }
  const x = await load(c.id);
  if (!x || x.bill.provider !== "razorpay" || !APPROVED.includes(x.bill.status)) return;
  const b = x.bill, at = seen(), s = await rzp<{ status: string; current_end: number | null }>(`/subscriptions/${b.sub}`).catch(() => null);
  if (!s) return;
  const end = s.current_end ? s.current_end * 1000 : null;
  if (end && end > (b.paidUntil ?? 0) + DAY) {
    const inv = await rzp<{ items: Invoice[] }>(`/invoices?subscription_id=${b.sub}&count=100`).catch(() => null);
    const paid = (inv?.items ?? []).filter((i) => i.status === "paid" && i.payment_id && !b.charges.some((y) => y.id === i.payment_id)).sort((p, q) => (p.paid_at ?? 0) - (q.paid_at ?? 0));
    for (const i of paid) await handle({ type: "subscription.charged", sub: b.sub, at, currentEnd: i.billing_end ? i.billing_end * 1000 : s.status === "active" ? end : null, payment: { id: i.payment_id!, inr: Math.round((i.amount_paid || 0) / 100), ...(i.paid_at ? { at: i.paid_at * 1000 } : {}) } }, c.id);
  }
  const now = (await load(c.id))?.bill.status;
  if (s.status === "active" && now && ["pending", "halted", "paused"].includes(now)) await handle({ type: "subscription.activated", sub: b.sub, at }, c.id);
  else if (["cancelled", "halted", "completed", "paused", "pending"].includes(s.status) && s.status !== now) await handle({ type: `subscription.${s.status}`, sub: b.sub, at }, c.id);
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
  const b = ["authenticated", "charged"].includes(event) ? c.bill.next ?? c.bill : c.bill;
  const pay = event === "charged" ? { payment: { entity: { id: `pay_practice_${newId().slice(0, 12)}`, amount: b.priceInr * 100 } } } : {};
  const raw = JSON.stringify({ event: `subscription.${event}`, payload: { subscription: { entity: { id: b.sub, notes: { app: "clinics", clinic: id } } }, ...pay } } satisfies Hook);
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
