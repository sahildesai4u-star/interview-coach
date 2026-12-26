"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";
import { showPhone } from "@/lib/rules";
import type { Lang, WaSetup } from "@/lib/types";
const NAMES: Record<Lang, string> = { en: "English", mr: "मराठी", hi: "हिंदी" };
/** One WhatsApp number per clinic: who gets each request, in which language. */
export function WaSet({ id, wa, mode, test, email, phone }: { id: string; wa: WaSetup; mode: "meta" | "practice" | "off"; test: boolean; email: string; phone: string }) {
  const [number, setNumber] = useState(showPhone(wa.number || phone)), [lang, setLang] = useState<Lang>(wa.lang), [edit, setEdit] = useState(!wa.number), [busy, setBusy] = useState(false), [err, setErr] = useState(""), router = useRouter();
  async function go(body: object) { setBusy(true); setErr(""); const r = await send(`/api/clinic/${id}`, body); setBusy(false); setErr(r.error || ""); if (!r.error) setEdit(false); router.refresh(); return !r.error; }
  const phones = test && <p><Link className="btn yellow" href={`/practice/wa/${id}`}>Open the practice phones</Link></p>;
  if (mode === "off") return <aside className="waset"><h2>Requests on WhatsApp</h2><p>This isn’t switched on yet. Until then, each request comes to {email}.</p></aside>;
  const waiting = wa.number && !wa.yesAt;
  return (<aside className="waset" aria-label="Requests on WhatsApp"><h2>Requests on WhatsApp</h2>
    {!edit && wa.yesAt ? <><p><span className={`state ${wa.on ? "on" : ""}`}>{wa.on ? "On" : "Off"}</span></p><p>{wa.on ? <>Each request goes to <b>{showPhone(wa.number)}</b>. Tap an answer there, and the patient gets it on WhatsApp.</> : <>Requests come to {email} for now.</>}</p>
      <div className="seg" role="group" aria-label="Language of the messages to you">{(["en", "mr", "hi"] as const).map((l) => <button key={l} type="button" lang={l} aria-pressed={wa.lang === l} disabled={busy} onClick={() => { setLang(l); void go({ act: "wa-change", lang: l }); }}>{NAMES[l]}</button>)}</div>
      {wa.failedAt && <p className="bad">The last message didn’t reach this phone, so we emailed you. Please check the number.</p>}
      <div className="row"><button type="button" className="btn two" disabled={busy} onClick={() => go({ act: "wa-change", on: !wa.on })}>{wa.on ? "Switch it off" : "Switch it on"}</button><button type="button" className="link" onClick={() => setEdit(true)}>Use another number</button></div></>
    : !edit && waiting ? <><p><span className="state">Waiting for a Yes</span></p><p>We sent a WhatsApp message to <b>{showPhone(wa.number)}</b>. Press “Yes” on that phone and requests start arriving there.</p><div className="row"><button type="button" className="btn two" disabled={busy} onClick={() => router.refresh()}>I pressed Yes</button><button type="button" className="link" disabled={busy} onClick={() => go({ act: "wa-number", number: wa.number, lang: wa.lang })}>Send it again</button><button type="button" className="link" onClick={() => setEdit(true)}>Use another number</button></div></>
    : <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); void go({ act: "wa-number", number, lang }); }}><p>Pick one phone, the doctor’s or the front desk’s. Every request goes there, and you answer with one tap.</p>
      <label>WhatsApp number<input type="tel" value={number} maxLength={16} onChange={(e) => setNumber(e.target.value)} /></label>
      <fieldset><legend>Messages to you in</legend><div className="seg">{(["en", "mr", "hi"] as const).map((l) => <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{NAMES[l]}</button>)}</div></fieldset>
      <div className="row"><button className="btn" disabled={busy}>{busy ? "Sending" : "Send a message to check it"}</button>{wa.number && <button type="button" className="btn two" onClick={() => setEdit(false)}>Cancel</button>}</div></form>}
    <p className="err" role="alert">{err}</p>{phones}
    <p className="small">Patients choose on your site whether they want the answer on WhatsApp or by a call. What they type to us is never passed on, so no health details travel this way.</p></aside>);
}
