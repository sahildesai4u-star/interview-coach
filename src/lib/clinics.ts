import "server-only";
import crypto from "node:crypto";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { addressOf, OPEN_FIRST, DEFAULT_PRICE, DAY, TEST, TRIAL_DAYS, TRY_FREE, trySite, APP_HOST, SUPPORT } from "./config";
import { access, autopayOn, dueMails, emptyBill, isOn, readyToTurnOn, toClose } from "./billing";
import { cleanSite, emailOk, emptySite, findings, nameProblem, onlyFactsChanged, lines, phoneNumber, slugProblem, words } from "./rules";
import { kindIn, leftOut, TRADE, tradeOf } from "./trades";
import { apartFrom, hash, richForKind } from "./rich";
import { dueAfter, isoOk } from "./workdays";
import { answers, BY_HAND } from "./reach";
import { domainIn, pathOf } from "./hosts";
import { ownOf } from "./home";
import { emailKey } from "./keys";
import { create, keys, read, remove, update } from "./store";
import { newId, session, type Session } from "./session";
import { account, editAccount } from "./account";
import { post } from "./mail";
import { subjectOf } from "./letters";
import { aiDownLetter, date, toClinic, toProveo } from "./notices";
import type { Clinic, Interest, Letter, Rich, Site, TradeId, WaSetup } from "./types";

const K = (id: string) => `clinic/${id}`;
export const idOk = (id: string) => /^[a-f0-9]{24}$/.test(id);
/** The time this clinic lives in. Only a test copy can move it. */
export const clock = (c: Pick<Clinic, "shift">) => Date.now() + (TEST ? c.shift || 0 : 0);

export const noWa = (): WaSetup => ({ number: "", on: false, lang: "en", askedAt: null, yesAt: null, failedAt: null });
/** Records made before a field existed get its empty value when they are read. */
const whole = (c: Clinic): Clinic => ({ ...c, trade: tradeOf(c.trade), dueBy: c.dueBy ?? null, onAt: c.onAt ?? (c.trialEndsAt ? c.approvedAt : null), mails: c.mails ?? [], draft: cleanSite({ ...c.draft, trade: tradeOf(c.trade) }), live: c.live ? cleanSite({ ...c.live, trade: tradeOf(c.trade) }) : null, talk: c.talk ?? [], place: c.place ?? "", wa: c.wa ?? noWa(), domain: c.domain ?? null, outbox: (c.outbox ?? []).filter((x) => x.letter) });
export const load = async (id: string) => { const c = idOk(id) ? (await read<Clinic>(K(id)))?.data : null; return c ? whole(c) : null; };
/** By the first part of a proveo.in address, or by a business's own domain once that is proven (hosts.ts writes it with _ for each dot). */
export async function bySlug(slug: string) {
  const own = domainIn(slug);
  if (own) { const d = await read<{ id: string }>(`domain/${own}`), c = d && (await load(d.data.id)); return c && c.domain?.name === own && c.domain.provenAt ? c : null; }
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const s = await read<{ id: string }>(`slug/${slug}`);
  return s ? load(s.data.id) : null;
}
/** Shows a change on the public pages at once instead of within a minute. */
export const refresh = (slug: string, own = "") => { for (const at of [slug, ...(own ? [pathOf(own)] : [])]) try { revalidatePath(`/site/${at}`); revalidatePath(`/site/${at}/rates`); } catch { /* outside a request */ } };
const pics = (s: Site | null) => (s ? [s.photo, s.logo, ...s.photos.map((x) => x.file), ...s.doctors.map((d) => d.photo), ...s.rates.map((x) => x.photo ?? "")] : []);
const photos = (c: Clinic) => [...new Set([...pics(c.draft), ...pics(c.live)])].filter(Boolean);
/** Only pictures this site already has, or the one just sent for it, may stand on it. Any other picture's name is dropped. */
function ownPics(s: Site, own: Set<string>): Site {
  if (pics(s).every((p) => !p || own.has(p))) return s;
  const ok = (p: string) => (own.has(p) ? p : "");
  return { ...s, photo: ok(s.photo), logo: ok(s.logo), photos: s.photos.filter((x) => own.has(x.file)), doctors: s.doctors.map((d) => ({ ...d, photo: ok(d.photo) })), rates: s.rates.map(({ photo, ...r }) => (photo && own.has(photo) ? { ...r, photo } : r)) };
}
/** `sent` is the name of a picture that was saved for this change. */
export async function change(id: string, edit: (c: Clinic) => Clinic | null, sent = "") {
  let had: string[] = [];
  const c = await update<Clinic>(K(id), (y) => {
    const x = whole(y); had = photos(x);
    const next = edit(x), own = new Set(sent ? [...had, sent] : had);
    return next && { ...next, draft: ownPics(next.draft, own), live: next.live && ownPics(next.live, own) };
  });
  if (!c) return c;
  refresh(c.slug, c.domain?.name);
  // A photo that neither the draft nor the live site uses any more is deleted.
  const keep = photos(c);
  await Promise.all(had.filter((p) => !keep.includes(p)).map((p) => remove(`photo/${p}`).catch(() => null)));
  return c;
}
export const note = (c: Clinic, what: string, by = ""): Clinic => ({ ...c, log: [{ at: clock(c), what, ...(by ? { by } : {}) }, ...c.log].slice(0, 80) });

/** Tells the clinic by email when something about how it signs in has changed. */
export async function securityMail(email: string, what: string, more: string) { const [c] = await clinicsOf(email); if (c) tell(c, toClinic.security(c, what, more)); }

/** Owner or approver of this clinic, else null. */
export async function mine(id: string): Promise<{ c: Clinic; who: Session } | null> {
  const [who, c] = await Promise.all([session(), load(id)]);
  return who && c && (who.admin || c.email === who.email) ? { c, who } : null;
}

export async function clinicsOf(email: string) {
  return (await Promise.all(((await account(email))?.clinics || []).map(load))).filter((c): c is Clinic => Boolean(c));
}
export async function everyone() {
  const ids = (await keys("clinic/")).map((k) => k.slice(7));
  const out: Clinic[] = [];
  for (let i = 0; i < ids.length; i += 20) out.push(...(await Promise.all(ids.slice(i, i + 20).map(load))).filter((c): c is Clinic => Boolean(c)));
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

type LookBook = Record<string, { r: Rich; area: string; at: number }>;
const place = (area: string) => area.toLowerCase().split(",")[0].replace(/[^\p{L}\p{N}]/gu, "");
/** What other sites of a kind look like: the ones from the same area first, then the newest. One small file for each kind, so that a build doesn't have to read every site. */
export async function looks(trade: TradeId, area: string, not = ""): Promise<Rich[]> {
  const book = (await read<LookBook>(`looks/${trade}`).catch(() => null))?.data ?? {}, here = place(area);
  return Object.entries(book).filter(([id]) => id !== not).map(([, x]) => x).sort((a, b) => Number(b.area === here) - Number(a.area === here) || b.at - a.at).slice(0, 40).map((x) => x.r);
}
/** Kept to the newest 400 of each kind. A look that can't be noted is no reason to stop a build. */
export async function noteLook(c: Clinic) {
  const r = c.draft.rich; if (!r) return;
  await update<LookBook>(`looks/${c.trade}`, (b) => { if (JSON.stringify(b[c.id]?.r) === JSON.stringify(r)) return null; const n = { ...b, [c.id]: { r, area: place(c.apply.area), at: Date.now() } }; return Object.fromEntries(Object.entries(n).sort((x, y) => y[1].at - x[1].at).slice(0, 400)); }, () => ({})).catch(() => null);
}
export const dropLook = (c: Clinic) => update<LookBook>(`looks/${c.trade}`, (b) => { if (!b[c.id]) return null; const n = { ...b }; delete n[c.id]; return n; }).catch(() => null);

export const slugFree = async (slug: string) => !slugProblem(slug) && !(await read(`slug/${slug}`));

/** Kinds we leave out and names that aren't theirs, said before anyone spends time on building. Null when all is well. */
export function applyProblem(trade: TradeId, name: string, kind: string): string | null {
  const n = nameProblem(name, trade), out = trade === "clinic" ? null : leftOut(kind) ?? leftOut(name);
  return n?.stop ? n.text : out ? `We don’t open sites for ${out.what} yet, because ${out.why}. If that isn’t what you do, write to ${SUPPORT}.` : null;
}
export async function apply(email: string, slug: string, a: Clinic["apply"], trade: TradeId = "clinic"): Promise<Clinic | string> {
  const bad = slugProblem(slug) ?? applyProblem(trade, a.clinic, a.kind);
  if (bad) return bad;
  const { accepting, kindsOff } = await settings();
  if (!accepting) return "Applications are closed for the moment. Please try again later.";
  if (kindsOff.includes(trade)) return `We aren’t starting new sites for this kind of business just now. Leave your name at ${APP_HOST}/interest and we’ll write to you when we do.`;
  const id = newId();
  // Three sites for one email is plenty, and keeps one person from filling the queue.
  const acc = await editAccount(email, (x) => (x.clinics.length >= 3 ? null : { ...x, clinics: [...x.clinics, id] }));
  if (!acc) return `This email already has 3 sites. Write to ${SUPPORT} to add another.`;
  const drop = () => editAccount(email, (x) => ({ ...x, clinics: x.clinics.filter((y) => y !== id) }));
  if (!(await create(`slug/${slug}`, { id }))) { await drop(); return "Someone has just taken this address. Please pick another."; }
  const draft = emptySite(trade);
  draft.name.en = words(a.clinic, 70);
  draft.world = kindIn(trade, a.kind).world;
  draft.rich = apartFrom({ ...richForKind(trade, Math.max(0, TRADE[trade].kinds.indexOf(kindIn(trade, a.kind)))), seed: hash(id) % 900 }, await looks(trade, a.area), trade);
  draft.phone = draft.whatsapp = phoneNumber(a.phone);
  const now = Date.now();
  const c: Clinic = {
    id, slug, email, createdAt: now, trade, apply: a, status: "building", held: false, draft, live: null, submittedAt: null, dueBy: null, approvedAt: null, reviewNote: "", onAt: null, trialEndsAt: null,
    bill: emptyBill(), ai: { steps: 0, day: "", today: 0, micro: 0 }, sent: {}, log: [{ at: now, what: "Applied" }], outbox: [], mails: [], shift: 0, talk: [], place: "", wa: noWa(),
  };
  await create(K(id), c);
  await noteLook(c);
  await cameFrom(c);
  tell(c, toClinic.received(c));
  tell(c, toProveo.applied(c));
  return c;
}

export const saveDraft = (id: string, site: unknown) => change(id, (c) => ({ ...c, draft: cleanSite({ ...(site as object), trade: c.trade }) }));

/** Sends the draft for approval, or puts it live at once when only rates, hours or the notice changed. */
export async function submit(id: string): Promise<{ c: Clinic; went: "live" | "review" } | { error: string }> {
  let went: "live" | "review" = "review", error = "", again = false;
  const { daysOff } = await settings();
  const c = await change(id, (x) => {
    const must = findings(x.draft).filter((f) => f.must);
    if (must.length) { error = must[0].text; return null; }
    if (x.status === "declined") { error = `This application was declined. Write to ${SUPPORT}.`; return null; }
    if (x.live && x.approvedAt && onlyFactsChanged(x.live, x.draft)) { went = "live"; return note({ ...x, live: x.draft }, "Prices, timings, notice or design updated"); }
    went = "review"; again = x.status === "review";
    // Sending it again while it waits doesn't push back the day we promised.
    return note({ ...x, status: "review", submittedAt: clock(x), dueBy: x.status === "review" && x.dueBy ? x.dueBy : dueAfter(clock(x), daysOff), reviewNote: "" }, x.approvedAt ? "Changes sent for approval" : "Site sent for approval");
  });
  if (!c) return { error: error || "This site wasn't found." };
  if (went === "review" && !again) { tell(c, toProveo.waiting(c)); tell(c, toClinic.waiting(c)); }
  return { c, went };
}

export const stamp = (s: Site) => crypto.createHash("sha256").update(JSON.stringify(s)).digest("hex").slice(0, 24);
export async function decide(id: string, what: "approve" | "changes" | "decline" | "hold" | "release", text: string, seen = "", by = "") {
  const c = await change(id, (x) => {
    const now = clock(x);
    const say = lines(text, 600), told = say ? [...x.talk, { at: now, from: "proveo" as const, text: say, ...(by ? { by } : {}) }].slice(-60) : x.talk;
    if (what === "approve") {
      // Only the version that was looked at can be approved, not one the clinic changed a second later.
      if (x.status !== "review" || seen !== stamp(x.draft) || findings(x.draft).some((f) => f.must)) return null;
      // A first approval opens nothing. The clinic turns the site on itself, and its free days start then.
      return note({ ...x, status: "approved", live: x.draft, dueBy: null, reviewNote: "", approvedAt: x.approvedAt ?? now }, x.approvedAt ? "Changes approved" : "Approved, ready to turn on", by);
    }
    if (what === "changes") return x.status === "review" ? note({ ...x, status: "changes", dueBy: null, reviewNote: say, talk: told }, "Asked for changes", by) : null;
    if (what === "decline") return x.approvedAt ? null : note({ ...x, status: "declined", dueBy: null, reviewNote: say, talk: told }, "Declined", by);
    return note({ ...x, held: what === "hold", reviewNote: what === "hold" ? say : "", talk: what === "hold" ? told : x.talk }, what === "hold" ? "Site switched off by Proveo" : "Site switched on again", by);
  });
  if (!c) return null;
  const first = c.log[0]?.what.startsWith("Approved,");
  tell(c, what === "approve" ? (first ? toClinic.approved(c) : toClinic.changesLive(c)) : what === "changes" ? toClinic.fix(c, c.reviewNote || "A few details need a second look.") : what === "decline" ? toClinic.declined(c, c.reviewNote) : what === "hold" ? toClinic.held(c, c.reviewNote) : toClinic.released(c));
  if (first && what === "approve" && BY_HAND && !trySite(c.id)) tell(c, toProveo.address(c, false));
  return c;
}

/** The clinic opens its approved site. This, and nothing earlier, starts the free days. It happens once. */
export async function turnOn(id: string): Promise<{ c: Clinic } | { error: string }> {
  let why = "Please reload the page and try again.", first = false;
  const was = await load(id);
  if (was && readyToTurnOn(was) && !trySite(id) && !(await answers(was.slug))) {
    // Pressing again and again sends Proveo one email a day, not one a press.
    const day = `address-${new Date().toISOString().slice(0, 10)}`;
    let fresh = false;
    const w = await change(id, (x) => { fresh = !x.sent[day]; return fresh ? { ...x, sent: { ...x.sent, [day]: Date.now() } } : null; });
    if (w && fresh) tell(w, toProveo.address(w, true));
    return { error: `We are still setting up ${addressOf(was.slug)}. Your free days haven\u2019t started. We have been told that you are ready, so please try again tomorrow.` };
  }
  const c = await change(id, (x) => {
    first = false;
    if (isOn(x)) { why = "Your site is already on."; return null; }
    if (x.held) { why = `Proveo has switched this site off. Write to ${SUPPORT}.`; return null; }
    if (!readyToTurnOn(x)) { why = "Your site can be turned on once we have approved it."; return null; }
    first = true;
    const now = clock(x);
    return note({ ...x, onAt: now, trialEndsAt: now + (trySite(id) ? TRY_FREE : TRIAL_DAYS * DAY) }, "Site turned on. Free days started");
  });
  if (!c || !first) return { error: why };
  tell(c, toClinic.on(c));
  tell(c, toProveo.on(c));
  return { c };
}

/** Gives a business more free days, or opens a paused site for some days. Only for a site that has been turned on and has no Autopay running, because Autopay already has its first payment day fixed. */
export async function extendTrial(id: string, days: number, by = ""): Promise<{ c: Clinic } | { error: string }> {
  if (!Number.isInteger(days) || days < 1 || days > 60) return { error: "Choose from 1 to 60 days." };
  let why = "This site wasn't found.";
  const c = await change(id, (x) => {
    if (!x.trialEndsAt) { why = "Free days start when the owner turns the site on. This one isn't on yet."; return null; }
    if (autopayOn(x.bill)) { why = "Autopay is already set up, so its first payment day can't move from here."; return null; }
    if (x.held) { why = "Proveo has switched this site off. Switch it on first."; return null; }
    why = "";
    // A checkout that was opened but never finished has the old day in it, so the next one starts afresh.
    // That old one is closed too (shut in pay.ts), or it could still be approved and charge before the new last day.
    const { next, ...b } = x.bill, left = next ? toClose(b, next.sub) : x.bill;
    const bill = left.status === "created" ? toClose({ ...left, status: "none" as const, sub: "", startAt: null }, left.sub) : left;
    return note({ ...x, bill, trialEndsAt: Math.max(x.trialEndsAt, x.bill.paidUntil ?? 0, clock(x)) + days * DAY }, `${days} more free ${days === 1 ? "day" : "days"} from Proveo`, by);
  });
  if (!c || why) return { error: why || "Please reload the page and try again." };
  tell(c, toClinic.moreDays(c, days));
  refresh(c.slug, c.domain?.name);
  return { c };
}

// ---------- email ----------

/** Work that can wait until the answer has gone out. */
export const later = (f: () => Promise<unknown>) => { try { after(f); } catch { void f(); } };
/** Sends one email about a clinic. On a test copy it is also kept with the clinic, so that the test tools can show it. */
export function tell(c: Clinic, l: Letter) {
  later(async () => {
    const went = await post(l, c.email);
    // The list of emails keeps the subject and not the words. Only a test copy keeps the whole letter, to show it on the page.
    await update<Clinic>(K(c.id), (x) => ({ ...x, mails: [{ at: clock(x), to: l.to, subject: l.subject, went }, ...(x.mails ?? [])].slice(0, 60), ...(TEST ? { outbox: [{ at: clock(x), to: l.to === "proveo" ? SUPPORT : x.email, letter: l, went }, ...(x.outbox ?? [])].slice(0, 40) } : {}) }));
  });
}
/** Tells Proveo, once a day, that the AI turns every request away. */
export async function aiDown(said: string) {
  if (await create(`alert/ai-${new Date().toISOString().slice(0, 10)}`, { at: Date.now() })) await post(aiDownLetter(said.replace(/sk-ant-\S+/g, "[key]").slice(0, 160)), SUPPORT);
}
export { date };

/** The conversation as the business may see it: never which person at Proveo wrote a line. */
export const talkOut = (c: Clinic) => c.talk.map(({ at, from, text }) => ({ at, from, text }));

/** A question or a wish from the clinic, or Proveo's answer. Both sides see the whole conversation, and each gets an email. */
export async function write(id: string, from: "clinic" | "proveo", text: string, by = "") {
  const say = lines(text, 1500);
  if (say.length < 2) return "Please write your message.";
  let full = false;
  const c = await change(id, (x) => {
    const now = clock(x);
    full = from === "clinic" && x.talk.filter((t) => t.from === "clinic" && now - t.at < DAY).length >= 20;
    return full ? null : { ...x, talk: [...x.talk, { at: now, from, text: say, ...(by ? { by } : {}) }].slice(-60) };
  });
  if (!c) return full ? `That is a lot of messages for one day. Please write to ${SUPPORT}.` : "This couldn't be sent. Please try again.";
  if (from === "clinic") { tell(c, toProveo.wrote(c, say)); tell(c, toClinic.asked(c, say)); } else tell(c, toClinic.answer(c, say));
  return c;
}

/** Sends whatever reminders are due. Each is marked as sent before it goes, so a second run can't repeat it. */
export async function remind(c: Clinic) {
  for (const m of dueMails(c, clock(c))) {
    let ours = false;
    const x = await change(c.id, (y) => { ours = !y.sent[m.key]; return ours ? { ...y, sent: { ...y.sent, [m.key]: clock(y) } } : null; });
    if (!ours || !x) continue;
    if (m.kind === "dueToday" || m.kind === "late") { tell(x, toProveo[m.kind](x)); continue; }
    tell(x, toClinic[m.kind](x, `₹${(await settings()).priceInr.toLocaleString("en-IN")}`));
    if (m.kind === "failed" || m.kind === "halted") tell(x, toProveo.failing(x));
  }
}

// ---------- people who would like a site ----------

const I = (contact: string) => `interest/${emailKey(contact)}`;
export type NewInterest = Pick<Interest, "trade" | "kind" | "name" | "business" | "area" | "email" | "phone" | "when" | "note">;
/** One record for each email or number, so writing twice brings no second email. */
export async function addInterest(n: NewInterest): Promise<Interest | null> {
  const id = newId(), now = Date.now(), k = I(n.email || n.phone), day = new Date(now).toISOString().slice(0, 10);
  let full = false, first = false;
  await update<{ n: number }>(`interestcap/${day}`, (x) => { full = x.n >= 300; return full ? null : { n: x.n + 1 }; }, () => ({ n: 0 }));
  if (full) return null;
  const made = await update<Interest>(k, (x) => { first = !x.at; return { ...x, ...n, at: x.at || now, done: false, status: undefined }; }, () => ({ id, at: 0, ...n, done: false, clinic: "", mails: [] }));
  if (!made) return null;
  if (first) later(async () => {
    const letters = [toProveo.interest(made), ...(made.email ? [toClinic.interest(made, (await settings()).accepting)] : [])], mails: Clinic["mails"] = [];
    for (const l of letters) mails.push({ at: Date.now(), to: l.to, subject: subjectOf(l), went: await post(l, made.email) });
    await update<Interest>(k, (x) => ({ ...x, mails: [...mails, ...x.mails].slice(0, 20) }));
  });
  return made;
}
/** Someone who left their interest and has now applied is marked, so nobody writes to them as if they hadn't. */
async function cameFrom(c: Clinic) { for (const x of [c.email, c.apply.phone]) if (x) await update<Interest>(I(x), (y) => ({ ...y, clinic: c.id })).catch(() => null); }
export async function interests(): Promise<Interest[]> {
  const ks = await keys("interest/"), out: Interest[] = [];
  for (let i = 0; i < ks.length; i += 20) out.push(...(await Promise.all(ks.slice(i, i + 20).map((k) => read<Interest>(k)))).flatMap((x) => (x?.data.at ? [x.data] : [])));
  return out.sort((a, b) => b.at - a.at);
}
const interestKey = async (id: string) => { const x = (await interests()).find((y) => y.id === id); return x ? I(x.email || x.phone) : null; };
export async function markInterest(id: string, to: Pick<Interest, "status" | "remark">) { const k = await interestKey(id); return k ? update<Interest>(k, (x) => ({ ...x, ...(to.status ? { status: to.status, done: to.status !== "new" } : {}), ...(to.remark !== undefined ? { remark: lines(to.remark, 1000) } : {}) })) : null; }
export async function dropInterest(id: string) { const k = await interestKey(id); if (k) await remove(k); return Boolean(k); }
/** Kept for a year, as the privacy page says. */
export async function sweepInterest() { for (const x of await interests()) if (Date.now() - x.at > 365 * DAY) await remove(I(x.email || x.phone)); for (const k of await keys("interestcap/")) if (k.slice(12) < new Date(Date.now() - 3 * DAY).toISOString().slice(0, 10)) await remove(k); }
export const contactOk = (v: string) => (emailOk(v.trim()) ? { email: v.trim().toLowerCase(), phone: "" } : phoneNumber(v) ? { email: "", phone: phoneNumber(v) } : null);

// ---------- settings ----------

/** `daysOff` are extra days when nobody checks sites, as 2027-01-14. They count in the day we promise from then on. */
export type Settings = { priceInr: number; priceSet: boolean; accepting: boolean; daysOff: string[]; /** What each extra day off is for. */ dayNames: Record<string, string>; /** Kinds that may leave their interest but not start building for now. */ kindsOff: TradeId[] };
export async function settings(): Promise<Settings> {
  const s: Partial<Settings> = { priceSet: true, ...(await read<Partial<Settings>>("settings"))?.data };
  // The real site is open for building when its host says so (CLINICS_OPEN); the switch on the admin's Websites tab wins over that.
  return { priceInr: s.priceInr ?? DEFAULT_PRICE, priceSet: s.priceSet ?? false, accepting: s.accepting ?? OPEN_FIRST, daysOff: (s.daysOff ?? []).filter(isoOk), dayNames: s.dayNames ?? {}, kindsOff: (s.kindsOff ?? []).filter((t) => Object.hasOwn(TRADE, t)) };
}
export const setSettings = (s: Partial<Settings>) => update<Partial<Settings>>("settings", (x) => ({ ...x, ...s }), () => ({}));

/** Lets go of a domain, but only if it is still this site's. */
export async function freeDomain(id: string, name: string) { const d = await read<{ id: string }>(`domain/${name}`); if (d?.data.id === id) await remove(`domain/${name}`).catch(() => null); }

/** Removes a clinic and everything kept for it. */
export async function erase(c: Clinic) {
  await editAccount(c.email, (x) => ({ ...x, clinics: x.clinics.filter((y) => y !== c.id) }));
  await Promise.all([`enquiries/${c.id}`, `slug/${c.slug}`, `wapractice/${c.id}`, ...photos(c).map((p) => `photo/${p}`)].map((k) => remove(k).catch(() => null)));
  await dropLook(c);
  if (c.domain) await freeDomain(c.id, c.domain.name);
  await remove(K(c.id));
  tell(c, toProveo.deleted(c));
  refresh(c.slug, c.domain?.name);
}

export type PublicView = { slug: string; /** Its main address: the business's own domain while that opens, else the one under ours. */ home: string; site: Site; open: boolean; why: string };
/** What a visitor may see. A paused site gives only the name, phone and address, so patients aren't stranded. */
export function publicView(c: Clinic): PublicView | null {
  const a = access(c, clock(c));
  if (!c.live || a.why === "hidden" || a.why === "held") return null;
  if (a.open) return { slug: c.slug, home: ownOf(c), site: c.live, open: true, why: a.why };
  const l = c.live, bare = emptySite(c.trade);
  return { slug: c.slug, home: ownOf(c), open: false, why: a.why, site: { ...bare, name: l.name, kind: l.kind, world: l.world, rich: l.rich, tone: l.tone, letters: l.letters, paint: l.paint, corners: l.corners, langs: l.langs, phone: l.phone, address: l.address } };
}
