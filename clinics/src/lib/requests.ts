import "server-only";
import crypto from "node:crypto";
import { DAY, SUPPORT, TEST } from "./config";
import { change, clock, load, tell } from "./clinics";
import { toClinic } from "./notices";
import { showPhone } from "./rules";
import { create, keys, read, remove, update } from "./store";
import { newId, same, sign } from "./session";
import { clinicPressed, clinicTyped, newRequest, patientPressed, patientTyped, type Out, type Step } from "./wa-flow";
import { fill, labels, nameFor, WA, whenText, type WaKind } from "./wa-words";
import type { Clinic, Enquiry, Lang } from "./types";

// Patients asking for a time, and the answers going back and forth on WhatsApp.
//
// One Proveo WhatsApp number serves every clinic, through Meta's own Cloud API. On a test copy nothing reaches WhatsApp:
// each message is put on a practice screen with two phones, and pressing a button there runs the same code as a real reply.

const KEEP = 90 * DAY, E = (id: string) => `enquiries/${id}`;
const TOKEN = (process.env.WHATSAPP_TOKEN || "").trim(), PHONE_ID = (process.env.WHATSAPP_PHONE_ID || "").trim(), APP_SECRET = (process.env.WHATSAPP_APP_SECRET || "").trim();
export const waMode = (): "meta" | "practice" | "off" => (TEST ? "practice" : TOKEN && PHONE_ID && APP_SECRET ? "meta" : "off");
/** Requests from this clinic's site go to WhatsApp, and its patients may choose to be answered there. */
export const waReady = (c: Clinic) => waMode() !== "off" && c.wa.on && Boolean(c.wa.yesAt && c.wa.number);

export async function enquiries(c: Clinic) { const now = clock(c); return ((await read<Enquiry[]>(E(c.id)))?.data ?? []).filter((x) => now - x.at < KEEP); }

export async function addEnquiry(c: Clinic, e: Pick<Enquiry, "name" | "phone" | "day" | "time" | "wa" | "lang" | "about" | "batch">) {
  let full = false, made: Enquiry | null = null;
  await update<Enquiry[]>(E(c.id), (l) => {
    const now = clock(c), fresh = l.filter((x) => now - x.at < KEEP);
    made = null;
    full = fresh.filter((x) => now - x.at < DAY).length >= 60;
    if (full) return null;
    // Tapping twice shouldn't make two requests.
    if (fresh.some((x) => x.phone === e.phone && x.day === e.day && x.time === e.time && !x.done)) return fresh;
    made = { ...e, wa: Boolean(e.wa && waReady(c)), id: newId().slice(0, 10), at: now, done: false, answer: "none", offer: null, picking: false, answeredAt: null, told: null };
    return [made, ...fresh].slice(0, 600);
  }, () => []);
  if (full) return false;
  const m = made as Enquiry | null;
  if (!m) return true;
  const sent = waReady(c) && (await deliver(c, newRequest(c, m), m));
  if (!sent) tell(c, toClinic.request(c, whenText(m, "en"), waReady(c) ? "whatsapp" : undefined, m.about?.en));
  return true;
}
export const markEnquiry = (cid: string, eid: string, what: "done" | "open" | "delete") =>
  update<Enquiry[]>(E(cid), (l) => (what === "delete" ? l.filter((x) => x.id !== eid) : l.map((x) => (x.id === eid ? { ...x, done: what === "done" } : x))));

/** The clinic answers, from WhatsApp or from its page. Both go through the same rules, so the two always agree. */
export async function clinicAnswers(c: Clinic, eid: string, act: string, fromPage = false) {
  const s = await run(c, (l) => { const e = l.find((x) => x.id === eid); return e ? clinicPressed(c, e, act, clock(c)) : null; });
  if (!s) return null;
  for (const o of s.out) if (!(fromPage && o.to === "clinic")) await deliver(c, o, s.e);
  return s;
}
async function run(c: Clinic, f: (l: Enquiry[]) => Step | { e: null; out: Out[] } | null) {
  let step: Step | { e: null; out: Out[] } | null = null;
  await update<Enquiry[]>(E(c.id), (l) => {
    step = f(l);
    const e = step?.e;
    // One request at a time waits for a typed time, so a time can't land on the wrong patient.
    return e ? l.map((x) => (x.id === e.id ? e : e.picking ? { ...x, picking: false } : x)) : null;
  });
  return step as Step | null;
}

// ---------- sending ----------

/** Which clinic or request a phone last heard about, whether it may be written to freely, and whether it said stop. The number itself is not kept here. */
type Line = { clinic?: string; patient?: { cid: string; eid: string }; last?: "clinic" | "patient"; openTill: number; stop?: boolean; at: number; helped?: number };
const L = (phone: string) => `waline/${crypto.createHash("sha256").update(sign(`p:${phone}`)).digest("hex").slice(0, 32)}`;
const line = (phone: string, f: (x: Line) => Line) => update<Line>(L(phone), f, () => ({ openTill: 0, at: 0 }));

export type Practice = { id: string; to: "clinic" | "patient"; mine: boolean; kind: WaKind | "said"; lang: Lang; text: string; buttons: { id: string; title: string }[]; pressed?: string; at: number; pay: "template" | "answer" | ""; eid: string }[];
const P = (id: string) => `wapractice/${id}`;
export const practiceLog = async (id: string) => (await read<Practice>(P(id)))?.data ?? [];
const jot = (id: string, m: Practice[number]) => update<Practice>(P(id), (l) => [...l, m].slice(-80), () => []);

/** Sends one message. False when it didn't go, so that the caller can fall back to email or a phone call. */
async function deliver(c: Clinic, o: Out, e: Enquiry | null): Promise<boolean> {
  const phone = o.to === "clinic" ? c.wa.number : e?.phone || "";
  if (!phone) return false;
  const def = WA[o.kind], text = fill(o.kind, o.lang, o.vars), names = labels(o.kind, o.lang), buttons = (o.buttons || []).map((b, i) => ({ id: `${c.id}.${b.id}`, title: b.title || names[i] || "" }));
  const at = (await read<Line>(L(phone)))?.data;
  if (at?.stop && o.kind !== "verify") return false;
  const open = (at?.openTill ?? 0) > Date.now(), asTemplate = Boolean(def.template) && !open;
  if (!open && !def.template) return false;
  await line(phone, (x) => ({ ...x, at: Date.now(), stop: o.kind === "verify" ? false : x.stop, last: o.to, ...(o.to === "clinic" ? { clinic: c.id } : e ? { patient: { cid: c.id, eid: e.id } } : {}) }));
  if (waMode() === "practice") { await jot(c.id, { id: newId().slice(0, 10), to: o.to, mine: false, kind: o.kind, lang: o.lang, text, buttons, at: clock(c), pay: asTemplate ? "template" : "answer", eid: e?.id || "" }); return true; }
  if (waMode() !== "meta") return false;
  const base = { messaging_product: "whatsapp", recipient_type: "individual", to: phone.replace("+", ""), biz_opaque_callback_data: [c.id, e?.id || "-", o.to, o.kind].join(".") };
  const body = asTemplate
    ? { ...base, type: "template", template: { name: def.template!.name, language: { code: o.lang }, components: [{ type: "body", parameters: o.vars.map((v) => ({ type: "text", text: v })) }, ...buttons.map((b, i) => ({ type: "button", sub_type: "quick_reply", index: String(i), parameters: [{ type: "payload", payload: b.id }] }))] } }
    : buttons.length ? { ...base, type: "interactive", interactive: { type: "button", body: { text }, action: { buttons: buttons.map((b) => ({ type: "reply", reply: { id: b.id, title: b.title.slice(0, 20) } })) } } }
    : { ...base, type: "text", text: { preview_url: false, body: text } };
  try {
    const r = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION || "v24.0"}/${PHONE_ID}/messages`, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
    if (!r.ok) console.error("WhatsApp refused", r.status, o.kind, (await r.text().catch(() => "")).replace(/\+?\d{8,}/g, "…").slice(0, 200));
    if (o.to === "patient" && e) await noteTold(c.id, e.id, r.ok ? "whatsapp" : "failed");
    return r.ok;
  } catch (x) { console.error("WhatsApp didn't answer", (x as Error).message); if (o.to === "patient" && e) await noteTold(c.id, e.id, "failed"); return false; }
}
const noteTold = (cid: string, eid: string, told: "whatsapp" | "failed") => update<Enquiry[]>(E(cid), (l) => l.map((x) => (x.id === eid ? { ...x, told } : x)));

/** The clinic names a WhatsApp number. Requests go there only after someone on that phone has pressed Yes. */
export async function setWa(id: string, number: string, lang: Lang): Promise<string | null> {
  if (waMode() === "off") return "WhatsApp isn't switched on at Proveo yet. Requests reach you by email until then.";
  let wait = false;
  const c = await change(id, (x) => {
    const now = clock(x);
    wait = Boolean(x.wa.askedAt && now - x.wa.askedAt < 60_000 && x.wa.number === number);
    return wait ? null : { ...x, wa: { number, on: false, lang, askedAt: now, yesAt: null, failedAt: null } };
  });
  if (!c) return wait ? "We just sent a message to this number. Please look at that phone." : "Please try again.";
  return (await deliver(c, { to: "clinic", kind: "verify", lang, vars: [nameFor(c, lang)], buttons: [{ id: "verify.yes" }, { id: "verify.no" }] }, null)) ? null : "This number couldn't be reached on WhatsApp. Please check it.";
}
export const changeWa = (id: string, x: Partial<Pick<Clinic["wa"], "on" | "lang">>) => change(id, (c) => ({ ...c, wa: { ...c.wa, ...(x.lang ? { lang: x.lang } : {}), ...(x.on === undefined ? {} : { on: x.on && Boolean(c.wa.yesAt) }) } }));

// ---------- receiving ----------

const STOP = /^\s*(stop|unsubscribe|थांब\S*|बंद\s*कर\S*|रोक\S*)\s*[.!]*\s*$/i;
/** A press or a typed message from someone's phone. `id` is WhatsApp's own number for it, so the same one never counts twice. */
export async function inbound(from: string, id: string, m: { press?: string; text?: string }) {
  if (!(await create(`waseen/${crypto.createHash("sha256").update(id).digest("hex").slice(0, 32)}`, { at: Date.now() }))) return;
  const stop = Boolean(m.text && STOP.test(m.text));
  const at = await line(from, (x) => ({ ...x, openTill: Date.now() + 23.5 * 3_600_000, at: Date.now(), ...(stop ? { stop: true } : m.press ? { stop: false } : {}) }));
  if (m.press) {
    const [cid, act, eid, ...rest] = m.press.split("."), c = await load(cid);
    if (!c) return;
    if (act === "verify") {
      if (from !== c.wa.number) return;
      const yes = eid === "yes";
      const x = await change(cid, (y) => (y.wa.number === from ? { ...y, wa: { ...y.wa, on: yes, yesAt: yes ? (y.wa.yesAt ?? clock(y)) : null } } : null));
      if (x && yes && !c.wa.yesAt) tell(x, toClinic.whatsappOn(x, showPhone(from)));
      return;
    }
    if (["ok", "other", "call", "at"].includes(act)) { if (from === c.wa.number && c.wa.yesAt) await clinicAnswers(c, eid, act === "at" ? `at.${rest.join(".")}` : act); return; }
    const s = await run(c, (l) => { const e = l.find((x) => x.id === eid); return e && e.phone === from ? patientPressed(c, e, act, clock(c)) : null; });
    if (s) for (const o of s.out) if (!(await deliver(c, o, s.e)) && o.to === "clinic") tell(c, toClinic.request(c, whenText(s.e!.offer ?? s.e!, "en"), "whatsapp"));
    return;
  }
  if (!m.text || !at) return;
  if (stop) {
    // A clinic that says stop gets its requests by email again. A patient simply hears nothing more.
    const c = at.clinic ? await load(at.clinic) : null;
    if (c && c.wa.number === from) await changeWa(c.id, { on: false });
    return;
  }
  if (at.last === "clinic" && at.clinic) {
    const c = await load(at.clinic);
    if (!c || c.wa.number !== from || !c.wa.yesAt) return;
    const s = await run(c, (l) => clinicTyped(c, l, m.text!, clock(c)));
    if (s) for (const o of s.out) await deliver(c, o, s.e);
  } else if (at.patient) {
    // One explanation an hour is enough for someone who keeps typing.
    if (at.helped && Date.now() - at.helped < 3_600_000) return;
    const c = await load(at.patient.cid), e = c && (await enquiries(c)).find((x) => x.id === at.patient!.eid);
    if (c && e && (await deliver(c, patientTyped(c, e), e))) await line(from, (x) => ({ ...x, helped: Date.now() }));
  }
}

type Hook = { entry?: { changes?: { value?: { metadata?: { phone_number_id?: string }; messages?: { id?: string; from?: string; type?: string; text?: { body?: string }; button?: { payload?: string }; interactive?: { button_reply?: { id?: string } } }[]; statuses?: { status?: string; biz_opaque_callback_data?: string }[] } }[] }[] };
/** Meta's messages to us. Each is signed with the app's secret; anything else is refused. */
export async function fromMeta(raw: string, signature: string): Promise<number> {
  if (waMode() !== "meta") return 503;
  if (!same(`sha256=${crypto.createHmac("sha256", APP_SECRET).update(raw).digest("hex")}`, signature)) return 401;
  let h: Hook; try { h = JSON.parse(raw) as Hook; } catch { return 400; }
  for (const ch of (h.entry ?? []).flatMap((x) => x.changes ?? [])) {
    if (ch.value?.metadata?.phone_number_id !== PHONE_ID) continue;
    for (const m of ch.value.messages ?? []) if (m.id && /^\d{8,15}$/.test(m.from || "")) await inbound(`+${m.from}`, m.id, { press: m.button?.payload || m.interactive?.button_reply?.id, text: m.type === "text" ? String(m.text?.body || "").slice(0, 500) : undefined });
    for (const s of ch.value.statuses ?? []) if (s.status === "failed") {
      const [cid, eid, to, kind] = (s.biz_opaque_callback_data || "").split("."), c = await load(cid || "");
      if (!c) continue;
      if (to === "patient") { await noteTold(cid, eid, "failed"); continue; }
      await change(cid, (x) => ({ ...x, wa: { ...x.wa, failedAt: clock(x) } }));
      const e = (await enquiries(c)).find((x) => x.id === eid);
      if (e && (kind === "request" || kind === "no")) tell(c, toClinic.request(c, whenText(e, "en"), "whatsapp"));
    }
  }
  return 200;
}

/** Practice screen: someone on one of the two phones presses a button or types. */
export async function practiceSay(c: Clinic, side: "clinic" | "patient", eid: string, m: { press?: string; text?: string }) {
  if (!TEST) return;
  const e = (await enquiries(c)).find((x) => x.id === eid), from = side === "clinic" ? c.wa.number : e?.phone;
  if (!from) return;
  if (m.press) await update<Practice>(P(c.id), (l) => l.map((x) => (x.buttons.some((b) => b.id === m.press) && !x.pressed ? { ...x, pressed: m.press } : x)));
  const title = m.press ? (await practiceLog(c.id)).flatMap((x) => x.buttons).find((b) => b.id === m.press)?.title || "" : (m.text || "").slice(0, 200);
  await jot(c.id, { id: newId().slice(0, 10), to: side, mine: true, kind: "said", lang: "en", text: title, buttons: [], at: clock(c), pay: "", eid });
  await line(from, (x) => ({ ...x, last: side, ...(side === "clinic" ? { clinic: c.id } : { patient: { cid: c.id, eid } }) }));
  await inbound(from, `practice-${newId()}`, m);
}
/** Empties the practice phones, and on a test copy also the notes on who wrote when, so that the cost shown next is a real first booking. */
export const practiceClear = async (id: string) => { await remove(P(id)); if (TEST) await Promise.all((await keys("waline/")).slice(0, 200).map((k) => remove(k))); };

/** Once a day: old notes about who wrote when are removed. */
export async function sweep() {
  for (const [dir, keep] of [["waseen/", 3 * DAY], ["waline/", KEEP]] as const) for (const k of (await keys(dir)).slice(0, 2000)) { const r = await read<{ at: number }>(k); if (r && Date.now() - r.data.at > keep) await remove(k); }
}
export const waHelp = SUPPORT;
