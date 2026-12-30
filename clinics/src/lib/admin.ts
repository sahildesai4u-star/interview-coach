import { FAMILIES } from "@/rich/colours";
import { IDEAS } from "@/rich/ideas";
import { IDEAS_FOR } from "./rich";
import "server-only";
import { account, turnOff } from "./account";
import type { Interest as Leaf, Mail, Overview, SiteDomain, SiteFull, SiteRow, SiteState } from "./admin-types";
import { access, autopayOn, readyToTurnOn } from "./billing";
import { clock, date, decide, erase, everyone, extendTrial, interests, load, markInterest, securityMail, setSettings, settings, stamp, write } from "./clinics";
import { addressOf, aiKey, DAY, GRACE_DAYS, ON_NETLIFY, TEST, TRIAL_DAYS } from "./config";
import { changes } from "./diff";
import { domainState, rootOf } from "./domain-rules";
import { checkDomain, dropDomain, setDomain } from "./domains";
import { googleMode } from "./google";
import { HAND } from "./hosts";
import { lookFor } from "./look";
import { mapsMode } from "./maps";
import { canSend } from "./mail";
import { mode, stopAutopay, testPayments } from "./pay";
import { enquiries, waMode } from "./requests";
import { findings, showPhone } from "./rules";
import { DAILY, ledgers } from "./spend";
import { TRADE } from "./trades";
import { TRADES, type Clinic, type Interest, type TradeId } from "./types";
import { stateOf } from "./view";
import { APPROVAL_DAYS, HOLIDAYS, isoOf, isoOk } from "./workdays";
import { WORLD } from "./worlds";

// Proveo's admin works from another app. Everything it may ask of this one is listed in `answer` below: the lists it shows, and
// the few things it may change. Each change goes through the same functions as the rest of this app, so emails, history and rules stay one.

export class No extends Error {}
const need = async (id: unknown) => { const c = await load(String(id ?? "")); if (!c) throw new No("This site wasn't found. It may have been deleted."); return c; };

function stateFor(c: Clinic, now: number): SiteState {
  if (c.status === "declined") return "declined";
  if (c.held) return "held";
  const a = access(c, now);
  if (a.why !== "hidden") return ({ held: "held", trial: "trial", paid: "paid", waiting: "paid", grace: "grace", ending: "ending", paused: "paused" } as const)[a.why];
  return c.status === "review" || c.status === "changes" ? c.status : readyToTurnOn(c) ? "ready" : "building";
}
const mailOf = (c: Clinic) => (m: Clinic["mails"][number]): Mail => ({ site: c.id, name: c.apply.clinic, at: m.at, to: m.to === "clinic" ? "owner" : "proveo", subject: m.subject, went: m.went });

const ownDomain = (c: Clinic): SiteDomain | null => {
  const d = c.domain; if (!d) return null;
  return { name: d.name, state: domainState(d), since: d.badAt ?? d.onAt ?? d.readyAt ?? d.addedAt, checkedAt: d.checkedAt, root: d.name === rootOf(d.name), lines: d.lines.map(({ ok, say }) => ({ ok, say })) };
};
/** Netlify advises at most 50 names for one project. A bare domain brings its www along, so it counts twice. */
const NAMES = 50;
const namesUsed = (all: Clinic[]) => 2 + HAND.length + all.filter((c) => c.approvedAt && !c.demo).length + all.reduce((n, c) => n + (c.domain?.readyAt && !c.demo ? (c.domain.name === rootOf(c.domain.name) ? 2 : 1) : 0), 0);

export function row(c: Clinic): SiteRow {
  const now = clock(c), a = access(c, now), w = WORLD[c.draft.world], tone = w.tones[c.draft.tone ? 1 : 0], last = c.talk.at(-1), b = c.bill;
  return {
    id: c.id, slug: c.slug, address: addressOf(c.slug), url: a.open ? (TEST ? `/site/${c.slug}` : `https://${addressOf(c.slug)}`) : "", name: c.apply.clinic,
    trade: c.trade, group: TRADE[c.trade].label, kind: c.apply.kind, other: c.trade === "other" ? c.apply.kind : "",
    design: { name: w.name, a: tone.btn, b: tone.sky1 },
    owner: { name: c.apply.doctor, role: c.apply.role, email: c.email, phone: c.apply.phone, area: c.apply.area },
    state: stateFor(c, now), label: stateOf(c, now).label, open: a.open, waiting: c.status === "review", back: c.status === "changes", update: c.status === "review" && Boolean(c.live),
    createdAt: c.createdAt, submittedAt: c.submittedAt, dueAt: c.status === "review" ? c.dueBy : null, approvedAt: c.approvedAt, openedAt: c.onAt, trialEndsAt: c.trialEndsAt, paidUntil: b.paidUntil, nextCharge: !b.stopping && (b.status === "authenticated" || b.status === "active") ? b.paidUntil ?? b.startAt ?? c.trialEndsAt : null,
    autopay: b.status === "pending" || b.status === "halted" ? "failed" : b.stopping ? "stopping" : autopayOn(b) ? "on" : "off", priceInr: b.priceInr, charges: b.charges,
    ai: { steps: c.ai.steps, micro: c.ai.micro },
    wa: { state: c.wa.yesAt && c.wa.on ? "on" : c.wa.askedAt && !c.wa.yesAt ? "waiting" : "off", number: c.wa.number, askedAt: c.wa.askedAt, failedAt: c.wa.failedAt },
    asked: last?.from === "clinic" ? { at: last.at, text: last.text } : null,
    mails: { sent: c.mails.filter((m) => m.went !== "failed").length, failed: c.mails.filter((m) => m.went === "failed").length, last: c.mails[0]?.at ?? null },
    sample: Boolean(c.demo), domain: ownDomain(c), now,
  };
}

const leaf = (x: Interest): Leaf => ({
  id: x.id, at: x.at, name: x.name, business: x.business, trade: x.trade, group: TRADE[x.trade].label, other: x.trade === "other" ? x.kind : "", area: x.area, phone: x.phone, email: x.email, when: x.when, words: x.note,
  status: x.clinic ? "joined" : x.status ?? (x.done ? "closed" : "new"), note: x.remark ?? "", site: x.clinic,
});

const on = (m: "google" | "practice" | "off") => (m === "google" ? "on" as const : m);
async function overview(): Promise<Overview> {
  if (TEST) await (await import("./admin-samples")).plant();
  const [all, list, s, days] = await Promise.all([everyone(), interests(), settings(), ledgers(31)]);
  const mails = [...all.flatMap((c) => c.mails.map(mailOf(c))), ...list.flatMap((x) => x.mails.map((m): Mail => ({ site: "", name: x.business || x.name, at: m.at, to: m.to === "clinic" ? "owner" : "proveo", subject: m.subject, went: m.went })))];
  return {
    now: Date.now(), sites: all.map(row), interest: list.map(leaf), mails: mails.sort((a, b) => b.at - a.at).slice(0, 400),
    trades: TRADES.map((t) => ({ id: t, label: TRADE[t].label, on: !s.kindsOff.includes(t), designs: IDEAS_FOR[t].length, kinds: TRADE[t].kinds.map((k) => k.label), asks: { time: "A time", batch: "A place in a batch", table: "A table", visit: "A home visit", "": "Nothing, it shows phone and WhatsApp" }[TRADE[t].asks], checks: TRADE[t].check })),
    settings: { priceInr: s.priceInr, priceSet: s.priceSet, accepting: s.accepting, trialDays: TRIAL_DAYS, approvalDays: APPROVAL_DAYS, graceDays: GRACE_DAYS, holidays: [...HOLIDAYS.map((day) => ({ day, name: "Public holiday", ours: false })), ...s.daysOff.map((day) => ({ day, name: s.dayNames[day] || "Day off", ours: true }))].filter((h) => h.day >= isoOf(Date.now())).sort((a, b) => a.day.localeCompare(b.day)) },
    ai: { cap: DAILY, days },
    health: { pay: mode() === "off" ? "off" : mode() === "practice" ? "practice" : testPayments() ? "test" : "live", mail: TEST ? "test" : canSend() ? "on" : "off", whatsapp: waMode() === "meta" ? "on" : waMode() === "practice" ? "practice" : "off", storage: ON_NETLIFY || Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID), maps: on(mapsMode()), google: on(googleMode()), ai: Boolean(aiKey()) },
    test: TEST, names: { used: namesUsed(all), most: NAMES },
  };
}

async function full(id: unknown): Promise<SiteFull> {
  const c = await need(id), r = row(c), d = c.draft, T = TRADE[c.trade], clinic = c.trade === "clinic";
  const [acc, asked] = await Promise.all([account(c.email), enquiries(c)]);
  const must = findings(d).filter((f) => f.must).map((f) => f.text);
  const facts: SiteFull["facts"] = [
    { label: "Applied by", value: `${c.apply.doctor}, ${c.apply.role.toLowerCase()}, on ${date(c.createdAt)}` },
    { label: "Phone", value: showPhone(c.apply.phone), ...(d.phone && d.phone !== c.apply.phone ? { warn: `The site shows another number: ${showPhone(d.phone)}` } : {}) },
    { label: "Email", value: c.email }, { label: "Area", value: c.apply.area }, { label: "What they run", value: `${T.label}: ${c.apply.kind}` }, { label: "Design", value: d.rich ? `${IDEAS[d.rich.idea].name}, in ${FAMILIES[d.rich.family].name} colours` : WORLD[d.world].name },
    ...(d.address.en ? [{ label: "Address", value: d.address.en }] : []),
    ...(c.trade === "food" ? [{ label: "FSSAI number", value: d.fssai || "Not given", ...(d.fssai ? {} : { warn: "Every food business has one" }) }] : []),
    ...(clinic && d.clinicReg ? [{ label: "Clinic registration", value: d.clinicReg }] : []),
    ...d.doctors.map((x) => ({ label: clinic ? "Doctor" : T.staff, value: [x.name.en, x.quals || (clinic ? "no degrees given" : ""), clinic && x.reg ? `registration ${x.reg}${x.council ? `, ${x.council}` : ""}` : ""].filter(Boolean).join(", "), ...(clinic && !x.reg ? { warn: "No registration number given" } : {}) })),
    ...d.offers.map((o) => ({ label: "Offer", value: `${o.text.en}, until ${o.till || "no date"}`, ...(o.till ? {} : { warn: "It has no last day" }) })),
    ...d.praise.map((o) => ({ label: "Customer’s words", value: `“${o.text}” ${o.by}`, ...(o.ok ? {} : { warn: "Not confirmed by the owner, so it isn’t shown" }) })),
  ];
  return {
    ...r, look: `/draft/${c.id}?look=${lookFor(c.id)}`, stamp: stamp(d), held: c.held, note: c.reviewNote, secondOn: Boolean(acc?.second?.on), ready: !must.length, approved: Boolean(c.approvedAt),
    facts, checks: T.check, must, diff: c.live && c.status === "review" ? changes(c.live, d) : null,
    talk: c.talk.map((t) => ({ at: t.at, from: t.from === "clinic" ? "them" : "proveo", text: t.text, by: t.by })), log: c.log, emails: c.mails.map(mailOf(c)),
    // How many, never who: the names and numbers of a business's customers stay with the business.
    requests: { total: asked.length, week: asked.filter((x) => clock(c) - x.at < 7 * DAY).length, waiting: asked.filter((x) => !x.done).length },
    bank: c.bill.provider === "razorpay" ? c.bill.sub : "",
  };
}

/** Who did it, for the history that only Proveo sees. */
const by = (b: Record<string, unknown>) => String(b.by ?? "").slice(0, 120);
const SHUT = "This can't be done now. Reload the page to see where the site stands.";
async function choose(b: Record<string, unknown>, what: "approve" | "changes" | "decline" | "hold" | "release") {
  const c = await decide(String(b.id), what, String(b.note ?? ""), String(b.seen ?? ""), by(b));
  if (!c) throw new No(what === "approve" ? "The owner changed something after you opened this page. Reload it and look again." : SHUT);
  return { name: c.apply.clinic };
}

const ACTS: Record<string, (b: Record<string, unknown>) => Promise<object>> = {
  overview, site: (b) => full(b.id),
  approve: (b) => choose(b, "approve"), changes: (b) => choose(b, "changes"), decline: (b) => choose(b, "decline"), hold: (b) => choose(b, "hold"), release: (b) => choose(b, "release"),
  async message(b) { const c = await write(String(b.id), "proveo", String(b.note ?? ""), by(b)); if (typeof c === "string") throw new No(c); return { name: c.apply.clinic }; },
  /** More free days, for a site that is on. It goes by email only: a line in the conversation would make a question that nobody has answered look answered. */
  async days(b) { const r = await extendTrial(String(b.id), Number(b.days), by(b)); if ("error" in r) throw new No(r.error); return { name: r.c.apply.clinic, until: r.c.trialEndsAt }; },
  async "autopay-stop"(b) { const c = await need(b.id), e = await stopAutopay(c); if (e) throw new No(e); return { name: c.apply.clinic }; },
  async "second-off"(b) {
    const c = await need(b.id); if (!(await account(c.email))?.second?.on) throw new No("Their authenticator is already off.");
    await turnOff(c.email); await securityMail(c.email, "Proveo switched off your authenticator", "You asked us to do this because you couldn't sign in. Please set up the authenticator again when you can.");
    return { name: c.apply.clinic };
  },
  async "domain-set"(b) { const r = await setDomain((await need(b.id)).id, String(b.domain ?? "").slice(0, 400), by(b), true); if ("error" in r) throw new No(r.error); return { name: r.c.apply.clinic, domain: r.c.domain!.name }; },
  async "domain-check"(b) { const r = await checkDomain((await need(b.id)).id); if ("error" in r) throw new No(r.error); return { name: r.c.apply.clinic, domain: r.c.domain!.name, state: domainState(r.c.domain!) }; },
  async "domain-drop"(b) { const c = await need(b.id), was = c.domain?.name ?? "", r = await dropDomain(c.id, by(b)); if ("error" in r) throw new No(r.error); return { name: r.c.apply.clinic, domain: was }; },
  async erase(b) {
    const c = await need(b.id); if (String(b.typed ?? "").trim().toLowerCase() !== c.slug) throw new No(`Type ${c.slug} to delete this site.`);
    if (["authenticated", "active", "pending", "halted", "paused"].includes(c.bill.status)) { const e = await stopAutopay(c); if (e) throw new No(e); }
    await erase(c); return { name: c.apply.clinic };
  },
  async price(b) { const p = Number(b.price); if (!Number.isInteger(p) || p < 99 || p > 15_000) throw new No("Choose a price from ₹99 to ₹15,000. Above that, UPI asks for a PIN every month."); await setSettings({ priceInr: p, priceSet: true }); return { ok: true }; },
  async accepting(b) { await setSettings({ accepting: b.on === true }); return { ok: true }; },
  async holiday(b) {
    const s = await settings(), gone = String(b.remove ?? ""), day = String(b.day ?? ""), names = { ...s.dayNames };
    if (gone) { delete names[gone]; await setSettings({ daysOff: s.daysOff.filter((x) => x !== gone), dayNames: names }); return { ok: true }; }
    if (!isoOk(day)) throw new No("Pick the day."); if (s.daysOff.length >= 60) throw new No("Remove an old day first.");
    await setSettings({ daysOff: [...new Set([...s.daysOff, day])].sort(), dayNames: { ...names, [day]: String(b.name ?? "").slice(0, 60) } }); return { ok: true };
  },
  async kind(b) { const id = String(b.id) as TradeId; if (!TRADES.includes(id)) throw new No("Unknown kind of business."); const s = await settings(); await setSettings({ kindsOff: b.on === true ? s.kindsOff.filter((x) => x !== id) : [...new Set([...s.kindsOff, id])] }); return { name: TRADE[id].label }; },
  async interest(b) { const st = ["new", "contacted", "joined", "closed"].find((x) => x === b.status) as Interest["status"]; const x = await markInterest(String(b.id), { status: st, remark: typeof b.note === "string" ? b.note : undefined }); if (!x) throw new No("This person wasn't found. They may have been removed after a year."); return { name: x.business || x.name }; },
  async samples() { if (!TEST) throw new No("Test copies only."); await (await import("./admin-samples")).plant(true); return { ok: true }; },
};

export async function answer(b: Record<string, unknown>): Promise<object> {
  const f = Object.hasOwn(ACTS, String(b.act)) ? ACTS[String(b.act)] : null;
  if (!f) return { error: "The website builder doesn't know this request." };
  try { return await f(b); } catch (e) { if (e instanceof No) return { error: e.message }; throw e; }
}
