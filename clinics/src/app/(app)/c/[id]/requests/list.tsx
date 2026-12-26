"use client";
import { useEffect, useState } from "react";
import { send } from "@/components/api";
import { showPhone } from "@/lib/rules";
import { clockText, dateText } from "@/lib/say";
import { answerText } from "@/lib/wa-words";
import type { Enquiry } from "@/lib/types";
const TIMES = Array.from({ length: 29 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
export function Requests({ id, first, live, ask }: { id: string; first: Enquiry[]; live: boolean; ask: boolean }) {
  const [list, setList] = useState(first), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [sure, setSure] = useState(""), [pick, setPick] = useState(""), [to, setTo] = useState({ day: "", time: "" });
  useEffect(() => setList(first), [first]);
  async function act(enquiry: string, body: object) { setBusy(enquiry); const r = await send<{ list: Enquiry[] }>(`/api/clinic/${id}`, { enquiry, ...body }); setBusy(""); setSure(""); setErr(r.error || ""); if (r.list) { setList(r.list); setPick(""); } }
  const mark = (x: string, what: string) => act(x, { act: "enquiry", what }), answer = (x: string, what: string) => act(x, { act: "answer", what });
  if (!list.length) return <p className="empty">{live ? ask ? "Nobody has asked yet. When a patient asks for a time on your site, the request shows here and reaches you on WhatsApp or by email." : "Asking for a time is switched off. You can switch it on under Site, in Hours and notice." : "Requests show here once your site is open."}</p>;
  const row = (x: Enquiry) => { const day = dateText(x.day, "en", { weekday: "long", day: "numeric", month: "long" }), a = x.answer && x.answer !== "none" ? x.answer : ""; return (
    <li key={x.id} className={x.done ? "done" : ""}>
      <div><h2>{x.name}</h2><p>{day}, {clockText(x.time, "en")}</p>{a && <p><span className={`state ${a === "confirmed" ? "on" : a === "declined" ? "off" : ""}`}>{answerText(x, "en")}</span></p>}
        {x.told === "failed" && <p className="bad">The answer didn’t reach this phone on WhatsApp. Please call.</p>}
        <p className="small">Asked on {new Date(x.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}. {x.wa ? "Wants the answer on WhatsApp." : "Wants a phone call."}</p></div>
      {!x.done && x.wa && a !== "confirmed" && (pick === x.id ? <div className="offer"><label>Day<input type="date" value={to.day} min={new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)} onChange={(e) => setTo({ ...to, day: e.target.value })} /></label><label>Time<select value={to.time} onChange={(e) => setTo({ ...to, time: e.target.value })}>{TIMES.map((t) => <option key={t} value={t}>{clockText(t, "en")}</option>)}</select></label><div className="row"><button type="button" className="btn" disabled={busy === x.id || !to.day} onClick={() => answer(x.id, `at.${to.day}.${to.time.replace(":", "")}`)}>Offer this time</button><button type="button" className="link" onClick={() => setPick("")}>Cancel</button></div></div>
        : <div className="row"><button type="button" className="btn" disabled={busy === x.id} onClick={() => answer(x.id, "ok")}>Confirm</button><button type="button" className="btn two" onClick={() => { setPick(x.id); setTo({ day: x.day, time: TIMES.includes(x.time) ? x.time : "18:00" }); }}>Another time</button><button type="button" className="btn two" disabled={busy === x.id} onClick={() => answer(x.id, "call")}>We will call</button></div>)}
      <div className="row"><a className={x.wa ? "link" : "btn"} href={`tel:${x.phone}`}>Call {showPhone(x.phone)}</a>
        <button type="button" className="link" disabled={busy === x.id} onClick={() => mark(x.id, x.done ? "open" : "done")}>{x.done ? "Not done yet" : "Mark as done"}</button>
        {sure === x.id ? <button type="button" className="link danger" disabled={busy === x.id} onClick={() => mark(x.id, "delete")}>Delete for good</button> : <button type="button" className="link" onClick={() => setSure(x.id)}>Delete</button>}</div>
    </li>); };
  return (<><p className="err" role="alert">{err}</p><ul className="asks">{[...list.filter((x) => !x.done), ...list.filter((x) => x.done)].map(row)}</ul><p className="small">Requests are deleted by themselves after 90 days.</p></>);
}
