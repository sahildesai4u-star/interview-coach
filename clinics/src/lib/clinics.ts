import "server-only";
import crypto from "node:crypto";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { BRAND, DEFAULT_PRICE, DAY, TEST, TRIAL_DAYS, addressOf, APP_HOST, SUPPORT } from "./config";
import { access, dueMails, emptyBill, type Mail } from "./billing";
import { cleanSite, emptySite, findings, onlyFactsChanged, phoneNumber, slugProblem, words } from "./rules";
import { create, keys, read, remove, update } from "./store";
import { emailKey, newId, session, type Session } from "./session";
import { kindOf } from "./kinds";
import { sendMail } from "./mail";
import type { Clinic, Enquiry, Site } from "./types";

const K = (id: string) => `clinic/${id}`;
export const idOk = (id: string) => /^[a-f0-9]{24}$/.test(id);
/** The time this clinic lives in. Only a test copy can move it. */
export const clock = (c: Pick<Clinic, "shift">) => Date.now() + (TEST ? c.shift || 0 : 0);

export const load = async (id: string) => (idOk(id) ? (await read<Clinic>(K(id)))?.data ?? null : null);
export async function bySlug(slug: string) {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const s = await read<{ id: string }>(`slug/${slug}`);
  return s ? load(s.data.id) : null;
}
/** Shows a change on the public pages at once instead of within a minute. */
export const refresh = (slug: string) => { try { revalidatePath(`/site/${slug}`); revalidatePath(`/site/${slug}/rates`); } catch { /* outside a request */ } };
const photos = (c: Clinic) => [c.draft.photo, c.live?.photo].filter((p): p is string => Boolean(p));
export async function change(id: string, edit: (c: Clinic) => Clinic | null) {
  let had: string[] = [];
  const c = await update<Clinic>(K(id), (x) => { had = photos(x); return edit(x); });
  if (!c) return c;
  refresh(c.slug);
  // A photo that neither the draft nor the live site uses any more is deleted.
  const keep = photos(c);
  await Promise.all(had.filter((p) => !keep.includes(p)).map((p) => remove(`photo/${p}`).catch(() => null)));
  return c;
}
const note = (c: Clinic, what: string): Clinic => ({ ...c, log: [{ at: clock(c), what }, ...c.log].slice(0, 80) });

/** Owner or approver of this clinic, else null. */
export async function mine(id: string): Promise<{ c: Clinic; who: Session } | null> {
  const [who, c] = await Promise.all([session(), load(id)]);
  return who && c && (who.admin || c.email === who.email) ? { c, who } : null;
}

type Account = { email: string; clinics: string[] };
export async function clinicsOf(email: string) {
  const a = await read<Account>(`account/${emailKey(email)}`);
  return (await Promise.all((a?.data.clinics || []).map(load))).filter((c): c is Clinic => Boolean(c));
}
export async function everyone() {
  const ids = (await keys("clinic/")).map((k) => k.slice(7));
  const out: Clinic[] = [];
  for (let i = 0; i < ids.length; i += 20) out.push(...(await Promise.all(ids.slice(i, i + 20).map(load))).filter((c): c is Clinic => Boolean(c)));
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

export const slugFree = async (slug: string) => !slugProblem(slug) && !(await read(`slug/${slug}`));

export async function apply(email: string, slug: string, a: Clinic["apply"]): Promise<Clinic | string> {
  const bad = slugProblem(slug);
  if (bad) return bad;
  if (!(await settings()).accepting) return "Applications are closed for the moment. Please try again later.";
  const id = newId();
  // Three sites for one email is plenty, and keeps one person from filling the queue.
  const acc = await update<Account>(`account/${emailKey(email)}`, (x) => (x.clinics.length >= 3 ? null : { ...x, clinics: [...x.clinics, id] }), () => ({ email, clinics: [] }));
  if (!acc) return `This email already has 3 clinics. Write to ${SUPPORT} to add another.`;
  const drop = () => update<Account>(`account/${emailKey(email)}`, (x) => ({ ...x, clinics: x.clinics.filter((y) => y !== id) }));
  if (!(await create(`slug/${slug}`, { id }))) { await drop(); return "Someone has just taken this address. Please pick another."; }
  const draft = emptySite();
  draft.name.en = words(a.clinic, 70);
  draft.world = kindOf(a.kind).world;
  draft.phone = draft.whatsapp = phoneNumber(a.phone);
  const now = Date.now();
  const c: Clinic = {
    id, slug, email, createdAt: now, apply: a, status: "building", held: false, draft, live: null, submittedAt: null, approvedAt: null, reviewNote: "", trialEndsAt: null,
    bill: emptyBill(), ai: { steps: 0, day: "", today: 0, micro: 0 }, sent: {}, log: [{ at: now, what: "Applied" }], outbox: [], shift: 0,
  };
  await create(K(id), c);
  return c;
}

export const saveDraft = (id: string, site: unknown) => change(id, (c) => ({ ...c, draft: cleanSite(site) }));

/** Sends the draft for approval, or puts it live at once when only rates, hours or the notice changed. */
export async function submit(id: string): Promise<{ c: Clinic; went: "live" | "review" } | { error: string }> {
  let went: "live" | "review" = "review", error = "";
  const c = await change(id, (x) => {
    const must = findings(x.draft).filter((f) => f.must);
    if (must.length) { error = must[0].text; return null; }
    if (x.status === "declined") { error = `This application was declined. Write to ${SUPPORT}.`; return null; }
    if (x.live && x.approvedAt && onlyFactsChanged(x.live, x.draft)) { went = "live"; return note({ ...x, live: x.draft }, "Rates, hours or notice updated"); }
    went = "review";
    return note({ ...x, status: "review", submittedAt: clock(x), reviewNote: "" }, x.live ? "Changes sent for approval" : "Site sent for approval");
  });
  if (!c) return { error: error || "This clinic wasn't found." };
  if (went === "review") later(() => team(`${c.apply.clinic} is waiting for approval`, `${c.apply.clinic} (${addressOf(c.slug)}) has sent ${c.live ? "changes" : "its site"} for approval.`, `/desk/${c.id}`));
  return { c, went };
}

export const stamp = (s: Site) => crypto.createHash("sha256").update(JSON.stringify(s)).digest("hex").slice(0, 24);
export async function decide(id: string, what: "approve" | "changes" | "decline" | "hold" | "release", text: string, seen = "") {
  const c = await change(id, (x) => {
    const now = clock(x);
    const say = words(text, 600);
    if (what === "approve") {
      // Only the version that was looked at can be approved, not one the clinic changed a second later.
      if (x.status !== "review" || seen !== stamp(x.draft) || findings(x.draft).some((f) => f.must)) return null;
      return note({ ...x, status: "approved", live: x.draft, reviewNote: "", approvedAt: x.approvedAt ?? now, trialEndsAt: x.trialEndsAt ?? now + TRIAL_DAYS * DAY }, x.approvedAt ? "Changes approved" : "Approved. Free days started");
    }
    if (what === "changes") return x.status === "review" ? note({ ...x, status: "changes", reviewNote: say }, "Asked for changes") : null;
    if (what === "decline") return x.approvedAt ? null : note({ ...x, status: "declined", reviewNote: say }, "Declined");
    return note({ ...x, held: what === "hold", reviewNote: what === "hold" ? say : "" }, what === "hold" ? "Site switched off by Proveo" : "Site switched on again");
  });
  if (!c) return null;
  const url = `/c/${c.id}`;
  if (what === "approve" && c.log.length && c.log[0].what.startsWith("Approved")) tell(c, `${c.apply.clinic} is live`, `Your clinic's website is open at ${addressOf(c.slug)}.\n\nIt is free for ${TRIAL_DAYS} days. We'll remind you before they end, and you can turn on Autopay whenever you like.`, "Open your page", url);
  else if (what === "approve") tell(c, "Your changes are live", `The changes to ${addressOf(c.slug)} are approved and live.`, "Open your page", url);
  if (what === "changes") tell(c, "One more step before your site opens", `Thank you for sending your site. Please look at this:\n\n${c.reviewNote || "A few details need a second look."}`, "Open your site", url);
  if (what === "decline") tell(c, "About your application", `We can't open a site for ${c.apply.clinic} at the moment.${c.reviewNote ? `\n\n${c.reviewNote}` : ""}\n\nYou can reply to ${SUPPORT}.`);
  if (what === "hold") tell(c, "Your site is switched off for now", `${addressOf(c.slug)} is not showing at the moment.${c.reviewNote ? `\n\n${c.reviewNote}` : ""}\n\nPlease write to ${SUPPORT}.`);
  return c;
}

// ---------- email ----------

const later = (f: () => Promise<unknown>) => { try { after(f); } catch { void f(); } };
export const appUrl = (p: string) => `https://${APP_HOST}${p}`;
export function tell(c: Clinic, subject: string, text: string, label?: string, pathname?: string) {
  later(async () => {
    if (TEST) await update<Clinic>(K(c.id), (x) => ({ ...x, outbox: [{ at: clock(x), to: x.email, subject, text }, ...x.outbox].slice(0, 30) }));
    else await sendMail(c.email, subject, text, label && pathname ? { label, url: appUrl(pathname) } : undefined);
  });
}
const team = (subject: string, text: string, pathname: string) => sendMail(SUPPORT, `${BRAND}: ${subject}`, text, { label: "Open the approvals page", url: appUrl(pathname) });

const MAILS: Record<Mail["kind"], (c: Clinic, price: string) => [string, string]> = {
  trial5: (c, p) => ["Your free days end soon", `${addressOf(c.slug)} has been open for a while now, and its free days end on ${date(c.trialEndsAt!)}.\n\nTo keep it open, turn on Autopay for ${p} a month. Nothing is taken before that date, and you can stop any time.`],
  trial1: (c, p) => ["Tomorrow is the last free day", `The free days for ${addressOf(c.slug)} end on ${date(c.trialEndsAt!)}.\n\nTurn on Autopay for ${p} a month and nothing changes for your patients. Without it, the site pauses. We keep everything, so you can open it again later.`],
  paused: (c, p) => ["Your clinic's site is paused", `${addressOf(c.slug)} now shows only your clinic's name and phone number.\n\nEverything you made is kept. Turn on Autopay for ${p} a month and the full site is back at once.`],
  failed: (c) => ["This month's payment didn't go through", `Your bank didn't complete the payment for ${addressOf(c.slug)}. This often happens when the balance was low for a moment.\n\nYour site stays open while the bank tries again over the next 3 days. If it still doesn't work, please set up Autopay again from your page by ${date((c.bill.failedAt ?? 0) + 7 * DAY)}.`],
};
export const date = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" });

/** Sends whatever reminders are due. Each is marked as sent before it goes, so a second run can't repeat it. */
export async function remind(c: Clinic) {
  for (const m of dueMails(c, clock(c))) {
    let ours = false;
    const x = await change(c.id, (y) => { ours = !y.sent[m.key]; return ours ? { ...y, sent: { ...y.sent, [m.key]: clock(y) } } : null; });
    if (!ours || !x) continue;
    const [subject, text] = MAILS[m.kind](x, `₹${(await settings()).priceInr.toLocaleString("en-IN")}`);
    tell(x, subject, text, "Open your plan", `/c/${x.id}/plan`);
  }
}

// ---------- settings ----------

export type Settings = { priceInr: number; priceSet: boolean; accepting: boolean };
export async function settings(): Promise<Settings> {
  const s = (await read<Partial<Settings>>("settings"))?.data ?? {};
  // The real site stays closed to applications until Sahil opens it on the approvals page.
  return { priceInr: s.priceInr ?? DEFAULT_PRICE, priceSet: s.priceSet ?? false, accepting: s.accepting ?? TEST };
}
export const setSettings = (s: Partial<Settings>) => update<Partial<Settings>>("settings", (x) => ({ ...x, ...s }), () => ({}));

// ---------- visitors asking for a time ----------

const KEEP = 90 * DAY;
export async function addEnquiry(c: Clinic, e: Omit<Enquiry, "id" | "at" | "done">) {
  let full = false;
  await update<Enquiry[]>(`enquiries/${c.id}`, (l) => {
    const now = clock(c), fresh = l.filter((x) => now - x.at < KEEP);
    full = fresh.filter((x) => now - x.at < DAY).length >= 60;
    if (full) return null;
    // Tapping twice shouldn't make two requests.
    if (fresh.some((x) => x.phone === e.phone && x.day === e.day && x.time === e.time && !x.done)) return fresh;
    return [{ ...e, id: newId().slice(0, 10), at: now, done: false }, ...fresh].slice(0, 600);
  }, () => []);
  if (!full) tell(c, "A patient asked for a time", `Someone has asked for ${e.time} on ${date(Date.parse(`${e.day}T06:30:00Z`))}.\n\nTheir name and number are on your page, not in this email.`, "See the request", `/c/${c.id}/requests`);
  return !full;
}
export async function enquiries(c: Clinic) { const now = clock(c); return ((await read<Enquiry[]>(`enquiries/${c.id}`))?.data ?? []).filter((x) => now - x.at < KEEP); }
export const markEnquiry = (cid: string, eid: string, what: "done" | "open" | "delete") =>
  update<Enquiry[]>(`enquiries/${cid}`, (l) => (what === "delete" ? l.filter((x) => x.id !== eid) : l.map((x) => (x.id === eid ? { ...x, done: what === "done" } : x))));

/** Removes a clinic and everything kept for it. */
export async function erase(c: Clinic) {
  await update<Account>(`account/${emailKey(c.email)}`, (x) => ({ ...x, clinics: x.clinics.filter((y) => y !== c.id) }));
  await Promise.all([remove(`enquiries/${c.id}`), remove(`slug/${c.slug}`), ...[c.draft.photo, c.live?.photo].filter(Boolean).map((p) => remove(`photo/${p}`))]);
  await remove(K(c.id));
  refresh(c.slug);
}

export type PublicView = { slug: string; site: Site; open: boolean; why: string };
/** What a visitor may see. A paused site gives only the name, phone and address, so patients aren't stranded. */
export function publicView(c: Clinic): PublicView | null {
  const a = access(c, clock(c));
  if (!c.live || a.why === "hidden" || a.why === "held") return null;
  if (a.open) return { slug: c.slug, site: c.live, open: true, why: a.why };
  const l = c.live, bare = emptySite();
  return { slug: c.slug, open: false, why: a.why, site: { ...bare, name: l.name, kind: l.kind, world: l.world, tone: l.tone, phone: l.phone, address: l.address } };
}
