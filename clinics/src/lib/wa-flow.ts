import { choices, clockText, meets } from "./say.ts";
import { minutes, showPhone } from "./rules.ts";
import { answerText, dayText, forWhat, nameFor, timeIn, type WaKind } from "./wa-words.ts";
import type { Clinic, Enquiry, Lang } from "./types.ts";

// The conversation between a clinic and a patient, as rules. Nothing here sends or stores anything, so every step can be tested by itself.
// A person's own words are never passed on. The clinic answers with a button or a time, the patient with a button, and each side
// gets Proveo's own approved wording. That keeps health details out, and WhatsApp forbids passing one person's chat to another.

export type Out = { to: "clinic" | "patient"; kind: WaKind; lang: Lang; vars: string[]; buttons?: { id: string; title?: string }[] };
export type Step = { e: Enquiry; out: Out[] };
type C = Pick<Clinic, "live" | "draft" | "apply" | "wa" | "trade">;
const phoneOf = (c: C) => showPhone((c.live ?? c.draft).phone || c.apply.phone);
const pl = (e: Enquiry): Lang => e.lang ?? "en";

/** The first message about a new request. */
export const newRequest = (c: C, e: Enquiry): Out => ({ to: "clinic", kind: "request", lang: c.wa.lang, vars: [nameFor(c, c.wa.lang), e.name, dayText(e.day, c.wa.lang), clockText(e.time, c.wa.lang), forWhat(e, c.wa.lang), showPhone(e.phone)], buttons: [{ id: `ok.${e.id}` }, { id: `other.${e.id}` }, { id: `call.${e.id}` }] });
const settled = (e: Enquiry) => e.answer === "confirmed" || e.answer === "off";
const late = (c: C, e: Enquiry): Step => ({ e, out: [{ to: "clinic", kind: "late", lang: c.wa.lang, vars: [answerText(e, c.wa.lang)] }] });

/** Tells the patient, if they chose WhatsApp, and tells the clinic what was passed on. */
function answer(c: C, e: Enquiry, kind: "confirmed" | "offer" | "calling", now: number): Step {
  const l = pl(e), k = c.wa.lang, at = e.offer ?? e, time = (x: Lang) => clockText(at.time, x);
  const next: Enquiry = { ...e, picking: false, answer: kind === "offer" ? "offered" : kind === "calling" ? "calling" : "confirmed", answeredAt: now, done: kind === "confirmed" };
  const patient: Out[] = !e.wa ? [] : [kind === "calling" ? { to: "patient", kind, lang: l, vars: [nameFor(c, l), phoneOf(c)] } : { to: "patient", kind, lang: l, vars: [nameFor(c, l), dayText(at.day, l), time(l), ...(kind === "confirmed" ? [forWhat(e, l)] : []), phoneOf(c)], ...(kind === "offer" ? { buttons: [{ id: `yes.${e.id}` }, { id: `no.${e.id}` }] } : {}) }];
  const word = answerText(next, k);
  // A patient who asked for a phone call gets no WhatsApp message, so the clinic must be told to ring.
  const clinic: Out = e.wa ? { to: "clinic", kind: "told", lang: k, vars: [e.name, word] } : { to: "clinic", kind: "ring", lang: k, vars: [e.name, showPhone(e.phone), word] };
  return { e: next, out: [...patient, clinic] };
}

/** Times to offer instead: the rest of the same day first, then the next open day. */
export function others(c: C, e: Enquiry, now: number) {
  // A batch meets when it meets, so its own next days are offered.
  const b = e.batch ? (c.live ?? c.draft).batches.find((x) => x.id === e.batch) : null;
  if (b) return meets(b, now, 5).filter((d) => d.iso !== e.day).slice(0, 3).map((d) => ({ day: d.iso, time: b.from }));
  const days = choices((c.live ?? c.draft).hours, now, 10), out: { day: string; time: string }[] = [], want = minutes(e.time);
  const same = days.find((d) => d.iso === e.day)?.times.filter((t) => t !== e.time).sort((a, b) => Math.abs(minutes(a) - want) - Math.abs(minutes(b) - want)) ?? [];
  same.slice(0, 2).forEach((time) => out.push({ day: e.day, time }));
  for (const d of days) { if (out.length >= 3) break; if (d.iso > e.day) out.push({ day: d.iso, time: [...d.times].sort((a, b) => Math.abs(minutes(a) - want) - Math.abs(minutes(b) - want))[0] }); }
  return out.slice(0, 3);
}

export function clinicPressed(c: C, e: Enquiry, act: string, now: number): Step | null {
  if (act === "ok") return settled(e) ? late(c, e) : answer(c, { ...e, offer: null }, "confirmed", now);
  if (act === "call") return settled(e) ? late(c, e) : answer(c, { ...e, offer: null }, "calling", now);
  if (act === "other") {
    if (settled(e)) return late(c, e);
    return { e: { ...e, picking: true }, out: [{ to: "clinic", kind: "choose", lang: c.wa.lang, vars: [e.name], buttons: others(c, e, now).map((o) => ({ id: `at.${e.id}.${o.day}.${o.time.replace(":", "")}`, title: shortWhen(o, c.wa.lang) })) }] };
  }
  const m = /^at\.(\d{4}-\d\d-\d\d)\.(\d\d)(\d\d)$/.exec(act);
  if (m) return settled(e) ? late(c, e) : answer(c, { ...e, offer: { day: m[1], time: `${m[2]}:${m[3]}` } }, "offer", now);
  return null;
}
/** A button title may have 20 letters: "Mon 28, 6:30 pm". */
export const shortWhen = (o: { day: string; time: string }, l: Lang) => { const t = clockText(o.time, l), d = new Date(`${o.day}T06:30:00Z`).toLocaleDateString({ en: "en-IN", mr: "mr-IN-u-nu-latn", hi: "hi-IN-u-nu-latn" }[l], { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric" }).replace(",", ""); return `${d}, ${t}`.slice(0, 20); };

/** The clinic typed something. Only a time is understood, and only for a request that is waiting for one. */
export function clinicTyped(c: C, list: Enquiry[], text: string, now: number): Step | { e: null; out: Out[] } {
  const e = list.find((x) => x.picking), k = c.wa.lang;
  const t = timeIn(text);
  if (e && t) {
    const here = new Date(now + 19_800_000).toISOString(), gone = e.day < here.slice(0, 10) || (e.day === here.slice(0, 10) && minutes(t) <= minutes(here.slice(11, 16)));
    // A time that has already gone by today means the clinic is thinking of another day, so it is asked again.
    if (!gone) return answer(c, { ...e, offer: { day: e.day, time: t } }, t === e.time ? "confirmed" : "offer", now);
  }
  return { e: null, out: [{ to: "clinic", kind: e ? "typed" : "helpClinic", lang: k, vars: [list[0]?.name ?? (k === "en" ? "someone" : k === "mr" ? "कोणाशी" : "किसी")] }] };
}
export function patientPressed(c: C, e: Enquiry, act: string, now: number): Step | null {
  const l = pl(e), k = c.wa.lang;
  if (!e.wa || e.answer !== "offered" || !e.offer || !["yes", "no"].includes(act)) return null;
  const parts = (x: Lang) => [dayText(e.offer!.day, x), clockText(e.offer!.time, x)];
  if (act === "yes") return { e: { ...e, answer: "confirmed", answeredAt: now, done: true }, out: [{ to: "patient", kind: "confirmed", lang: l, vars: [nameFor(c, l), ...parts(l), forWhat(e, l), phoneOf(c)] }, { to: "clinic", kind: "yes", lang: k, vars: [e.name, ...parts(k)] }] };
  return { e: { ...e, answer: "declined", answeredAt: now }, out: [{ to: "patient", kind: "declined", lang: l, vars: [nameFor(c, l), phoneOf(c)] }, { to: "clinic", kind: "no", lang: k, vars: [e.name, ...parts(k), showPhone(e.phone)] }] };
}
export const patientTyped = (c: C, e: Enquiry): Out => ({ to: "patient", kind: c.trade === "clinic" ? "helpPatient" : "helpCustomer", lang: pl(e), vars: [nameFor(c, pl(e)), phoneOf(c)] });
