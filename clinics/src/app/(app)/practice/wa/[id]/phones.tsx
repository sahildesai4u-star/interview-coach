"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";
import type { Practice } from "@/lib/requests";
import type { Lang } from "@/lib/types";
type Side = "clinic" | "patient";
const PAISE = 11.5, NAMES: Record<Lang, string> = { en: "English", mr: "मराठी", hi: "हिंदी" };
const time = (at: number) => new Date(at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
export function Phones({ id, clinic, number, ready, open, site, log, people }: { id: string; clinic: string; number: string; ready: boolean; open: boolean; site: string; log: Practice; people: { id: string; name: string; phone: string }[]; now: number }) {
  const [doing, setBusy] = useState(""), [waiting, start] = useTransition(), busy = doing || (waiting ? "wait" : ""), [err, setErr] = useState(""), [see, setSee] = useState<Side>("clinic"), [lang, setLang] = useState<Lang>("en"), router = useRouter();
  // The patient's phone shows the person who was last written to, or who last wrote.
  const last = [...log].reverse().find((m) => m.eid)?.eid || "", who = people.find((p) => p.id === last);
  async function go(key: string, body: object) { setBusy(key); setErr(""); const r = await send("/api/test", { id, ...body }); setErr(r.error || ""); start(() => router.refresh()); setBusy(""); }
  const mine = { clinic: log.filter((m) => m.to === "clinic"), patient: log.filter((m) => m.to === "patient" && m.eid === last) };
  const from = log.map((m) => m.kind === "request" && m.eid === last).lastIndexOf(true), now = from < 0 ? [] : log.slice(from).filter((m) => m.eid === last), sure = now.filter((m) => m.pay === "template").length, free = now.filter((m) => m.pay === "answer").length;
  const rs = (n: number) => `₹${((n * PAISE) / 100).toFixed(2)}`;
  return (<div className="phonebox">
    <div className="row send"><div className="seg" role="group" aria-label="The patient’s language">{(["en", "mr", "hi"] as const).map((l) => <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{NAMES[l]}</button>)}</div>
      <button type="button" className="btn" disabled={Boolean(busy) || !ready || !open} onClick={() => { setSee("clinic"); void go("new", { act: "wa-new", lang }); }}>{busy ? "One moment" : "Send a request as a patient"}</button>{open && <a href={`${site}#timings`} target="_blank" rel="noopener">Or use the form on the site</a>}{log.length > 0 && <button type="button" className="link" disabled={Boolean(busy)} onClick={() => go("clear", { act: "wa-clear" })}>Clear both phones</button>}</div>
    {!open ? <p className="tell">This clinic’s site isn’t open yet, so patients can’t ask. You can still check the number.</p> : !ready && <p className="tell">{number ? "Press “Yes” on the clinic’s phone first, so requests may go there." : "Choose a number on the Requests page first."}</p>}
    <p className="err" role="alert">{err}</p>
    <div className="seg which" role="group" aria-label="Which phone">{(["clinic", "patient"] as const).map((s) => <button key={s} type="button" aria-pressed={see === s} onClick={() => setSee(s)}>{s === "clinic" ? "Clinic’s phone" : "Patient’s phone"}{see !== s && mine[s].length > 0 && !mine[s].at(-1)!.mine && <i aria-label="new message" />}</button>)}</div>
    <div className="pair" data-see={see}>
      <Phone key={`c${id}`} title="Clinic’s phone" line={`${clinic}, ${number || "no number yet"}`} list={mine.clinic} busy={busy} press={(m, b) => go(b, { act: "wa", side: "clinic", eid: m.eid, press: b })} say={(t) => go("say", { act: "wa", side: "clinic", eid: last, text: t })} hint="Or type a time, such as 6:30 pm" />
      <Phone key={`p${last}`} title="Patient’s phone" line={who ? `${who.name}, ${who.phone}` : "A made-up patient"} list={mine.patient} busy={busy} press={(m, b) => go(b, { act: "wa", side: "patient", eid: m.eid, press: b })} say={(t) => go("say", { act: "wa", side: "patient", eid: last, text: t })} hint="Type something" /></div>
    {now.length > 0 && <section className="tally"><h2>What this booking costs</h2><p>{sure ? <><b>{rs(sure)}</b> so far, before tax: {sure} {sure === 1 ? "message" : "messages"} at 11.5 paise.</> : <b>Nothing so far.</b>}{free > 0 && ` Another ${free} ${free === 1 ? "answer is" : "answers are"} free, as long as Proveo’s number sends fewer than 1,000 such answers in the month. After that, add ${rs(free)}.`}</p></section>}
  </div>);
}
function Phone({ title, line, list, busy, press, say, hint }: { title: string; line: string; list: Practice; busy: string; press: (m: Practice[number], b: string) => void; say: (t: string) => void; hint: string }) {
  const [text, setText] = useState(""), end = useRef<HTMLOListElement>(null);
  useEffect(() => { end.current?.scrollTo({ top: end.current.scrollHeight, behavior: "smooth" }); }, [list.length]);
  return (<section className="handset" aria-label={title}><header><span aria-hidden="true">{title[0]}</span><div><b>{title}</b><small>{line}</small></div></header>
    <ol ref={end} tabIndex={0} aria-live="polite" aria-label="Messages">{list.length ? list.map((m) => <li key={m.id} className={m.mine ? "me" : ""}><div><p lang={m.lang}>{m.text}</p><small>{time(m.at)}</small></div>{m.buttons.length > 0 && <div className="answers">{m.buttons.map((b) => <button key={b.id} type="button" lang={m.lang} className={m.pressed === b.id ? "was" : ""} disabled={Boolean(busy)} onClick={() => press(m, b.id)}>{b.title}</button>)}</div>}</li>) : <li className="none">No messages yet.</li>}</ol>
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { say(text.trim()); setText(""); } }}><input aria-label={`Type on the ${title.toLowerCase()}`} placeholder={hint} value={text} maxLength={200} disabled={!list.length} onChange={(e) => setText(e.target.value)} /><button aria-label="Send" disabled={!text.trim() || Boolean(busy)}>➤</button></form></section>);
}
