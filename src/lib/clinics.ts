import "server-only";
import crypto from "node:crypto";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { DEFAULT_PRICE, DAY, TEST, TRIAL_DAYS, APP_HOST, SUPPORT } from "./config";
import { access, dueMails, emptyBill, type Mail } from "./billing";
import { cleanSite, emptySite, findings, onlyFactsChanged, lines, phoneNumber, slugProblem, words } from "./rules";
import { create, keys, read, remove, update } from "./store";
import { newId, session, type Session } from "./session";
import { account, editAccount } from "./account";
import { kindOf } from "./kinds";
import { post } from "./mail";
import { date, toClinic, toProveo } from "./notices";
import type { Clinic, Letter, Site, WaSetup } from "./types";

const K = (id: string) => `clinic/${id}`;
export const idOk = (id: string) => /^[a-f0-9]{24}$/.test(id);
/** The time this clinic lives in. Only a test copy can move it. */
export const clock = (c: Pick<Clinic, "shift">) => Date.now() + (TEST ? c.shift || 0 : 0);

export const noWa = (): WaSetup => ({ number: "", on: false, lang: "en", askedAt: null, yesAt: null, failedAt: null });
/** Records made before a field existed get its empty value when they are read. */
const whole = (c: Clinic): Clinic => ({ ...c, draft: cleanSite(c.draft), live: c.live ? cleanSite(c.live) : null, talk: c.talk ?? [], place: c.place ?? "", wa: c.wa ?? noWa(), outbox: (c.outbox ?? []).filter((x) => x.letter) });
export const load = async (id: string) => { const c = idOk(id) ? (await read<Clinic>(K(id)))?.data : null; return c ? whole(c) : null; };
export async function bySlug(slug: string) {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const s = await read<{ id: string }>(`slug/${slug}`);
  return s ? load(s.data.id) : null;
}
/** Shows a change on the public pages at once instead of within a minute. */
export const refresh = (slug: string) => { try { revalidatePath(`/site/${slug}`); revalidatePath(`/site/${slug}/rates`); } catch { /* outside a request */ } };
const pics = (s: Site | null) => (s ? [s.photo, s.logo, ...s.photos.map((x) => x.file), ...s.doctors.map((d) => d.photo)] : []);
const photos = (c: Clinic) => [...new Set([...pics(c.draft), ...pics(c.live)])].filter(Boolean);
export async function change(id: string, edit: (c: Clinic) => Clinic | null) {
  let had: string[] = [];
  const c = await update<Clinic>(K(id), (y) => { const x = whole(y); had = photos(x); return edit(x); });
  if (!c) return c;
  refresh(c.slug);
  // A photo that neither the draft nor the live site uses any more is deleted.
  const keep = photos(c);
  await Promise.all(had.filter((p) => !keep.includes(p)).map((p) => remove(`photo/${p}`).catch(() => null)));
  return c;
}
const note = (c: Clinic, what: string): Clinic => ({ ...c, log: [{ at: clock(c), what }, ...c.log].slice(0, 80) });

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

export const slugFree = async (slug: string) => !slugProblem(slug) && !(await read(`slug/${slug}`));

export async function apply(email: string, slug: string, a: Clinic["apply"]): Promise<Clinic | string> {
  const bad = slugProblem(slug);
  if (bad) return bad;
  if (!(await settings()).accepting) return "Applications are closed for the moment. Please try again later.";
  const id = newId();
  // Three sites for one email is plenty, and keeps one person from filling the queue.
  const acc = await editAccount(email, (x) => (x.clinics.length >= 3 ? null : { ...x, clinics: [...x.clinics, id] }));
  if (!acc) return `This email already has 3 clinics. Write to ${SUPPORT} to add another.`;
  const drop = () => editAccount(email, (x) => ({ ...x, clinics: x.clinics.filter((y) => y !== id) }));
  if (!(await create(`slug/${slug}`, { id }))) { await drop(); return "Someone has just taken this address. Please pick another."; }
  const draft = emptySite();
  draft.name.en = words(a.clinic, 70);
  draft.world = kindOf(a.kind).world;
  draft.phone = draft.whatsapp = phoneNumber(a.phone);
  const now = Date.now();
  const c: Clinic = {
    id, slug, email, createdAt: now, apply: a, status: "building", held: false, draft, live: null, submittedAt: null, approvedAt: null, reviewNote: "", trialEndsAt: null,
    bill: emptyBill(), ai: { steps: 0, day: "", today: 0, micro: 0 }, sent: {}, log: [{ at: now, what: "Applied" }], outbox: [], shift: 0, talk: [], place: "", wa: noWa(),
  };
  await create(K(id), c);
  tell(c, toClinic.received(c));
  tell(c, toProveo.applied(c));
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
    if (x.live && x.approvedAt && onlyFactsChanged(x.live, x.draft)) { went = "live"; return note({ ...x, live: x.draft }, "Rates, timings, notice or design updated"); }
    went = "review";
    return note({ ...x, status: "review", submittedAt: clock(x), reviewNote: "" }, x.live ? "Changes sent for approval" : "Site sent for approval");
  });
  if (!c) return { error: error || "This clinic wasn't found." };
  if (went === "review") { tell(c, toProveo.waiting(c)); tell(c, toClinic.waiting(c)); }
  return { c, went };
}

export const stamp = (s: Site) => crypto.createHash("sha256").update(JSON.stringify(s)).digest("hex").slice(0, 24);
export async function decide(id: string, what: "approve" | "changes" | "decline" | "hold" | "release", text: string, seen = "") {
  const c = await change(id, (x) => {
    const now = clock(x);
    const say = lines(text, 600), told = say ? [...x.talk, { at: now, from: "proveo" as const, text: say }].slice(-60) : x.talk;
    if (what === "approve") {
      // Only the version that was looked at can be approved, not one the clinic changed a second later.
      if (x.status !== "review" || seen !== stamp(x.draft) || findings(x.draft).some((f) => f.must)) return null;
      return note({ ...x, status: "approved", live: x.draft, reviewNote: "", approvedAt: x.approvedAt ?? now, trialEndsAt: x.trialEndsAt ?? now + TRIAL_DAYS * DAY }, x.approvedAt ? "Changes approved" : "Approved. Free days started");
    }
    if (what === "changes") return x.status === "review" ? note({ ...x, status: "changes", reviewNote: say, talk: told }, "Asked for changes") : null;
    if (what === "decline") return x.approvedAt ? null : note({ ...x, status: "declined", reviewNote: say, talk: told }, "Declined");
    return note({ ...x, held: what === "hold", reviewNote: what === "hold" ? say : "", talk: what === "hold" ? told : x.talk }, what === "hold" ? "Site switched off by Proveo" : "Site switched on again");
  });
  if (!c) return null;
  const first = c.log[0]?.what.startsWith("Approved");
  tell(c, what === "approve" ? (first ? toClinic.approved(c) : toClinic.changesLive(c)) : what === "changes" ? toClinic.fix(c, c.reviewNote || "A few details need a second look.") : what === "decline" ? toClinic.declined(c, c.reviewNote) : what === "hold" ? toClinic.held(c, c.reviewNote) : toClinic.released(c));
  return c;
}

// ---------- email ----------

const later = (f: () => Promise<unknown>) => { try { after(f); } catch { void f(); } };
/** Sends one email about a clinic. On a test copy it is also kept with the clinic, so that the test tools can show it. */
export function tell(c: Clinic, l: Letter) {
  later(async () => {
    const went = await post(l, c.email);
    if (TEST) await update<Clinic>(K(c.id), (x) => ({ ...x, outbox: [{ at: clock(x), to: l.to === "proveo" ? SUPPORT : x.email, letter: l, went }, ...(x.outbox ?? [])].slice(0, 40) }));
  });
}
export { date };

/** A question or a wish from the clinic, or Proveo's answer. Both sides see the whole conversation, and each gets an email. */
export async function write(id: string, from: "clinic" | "proveo", text: string) {
  const say = lines(text, 1500);
  if (say.length < 2) return "Please write your message.";
  let full = false;
  const c = await change(id, (x) => {
    const now = clock(x);
    full = from === "clinic" && x.talk.filter((t) => t.from === "clinic" && now - t.at < DAY).length >= 20;
    return full ? null : { ...x, talk: [...x.talk, { at: now, from, text: say }].slice(-60) };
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
    tell(x, toClinic[m.kind](x, `₹${(await settings()).priceInr.toLocaleString("en-IN")}`));
    if (m.kind === "failed") tell(x, toProveo.failing(x));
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

/** Removes a clinic and everything kept for it. */
export async function erase(c: Clinic) {
  await editAccount(c.email, (x) => ({ ...x, clinics: x.clinics.filter((y) => y !== c.id) }));
  await Promise.all([`enquiries/${c.id}`, `slug/${c.slug}`, `wapractice/${c.id}`, ...photos(c).map((p) => `photo/${p}`)].map((k) => remove(k).catch(() => null)));
  await remove(K(c.id));
  tell(c, toProveo.deleted(c));
  refresh(c.slug);
}

export type PublicView = { slug: string; site: Site; open: boolean; why: string };
/** What a visitor may see. A paused site gives only the name, phone and address, so patients aren't stranded. */
export function publicView(c: Clinic): PublicView | null {
  const a = access(c, clock(c));
  if (!c.live || a.why === "hidden" || a.why === "held") return null;
  if (a.open) return { slug: c.slug, site: c.live, open: true, why: a.why };
  const l = c.live, bare = emptySite();
  return { slug: c.slug, open: false, why: a.why, site: { ...bare, name: l.name, kind: l.kind, world: l.world, tone: l.tone, letters: l.letters, paint: l.paint, corners: l.corners, langs: l.langs, phone: l.phone, address: l.address } };
}
