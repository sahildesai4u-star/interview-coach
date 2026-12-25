"use client";
import { useState } from "react";
import { send } from "@/components/api";
import { showPhone } from "@/lib/rules";
import { clockText, dateText } from "@/lib/say";
import type { Enquiry } from "@/lib/types";
export function Requests({ id, first, live, ask }: { id: string; first: Enquiry[]; live: boolean; ask: boolean }) {
  const [list, setList] = useState(first), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [sure, setSure] = useState("");
  async function mark(enquiry: string, what: string) { setBusy(enquiry); const r = await send<{ list: Enquiry[] }>(`/api/clinic/${id}`, { act: "enquiry", enquiry, what }); setBusy(""); setSure(""); setErr(r.error || ""); if (r.list) setList(r.list); }
  if (!list.length) return <p className="empty">{live ? ask ? "Nobody has asked yet. When a patient asks for a time on your site, the request shows here and we email you." : "Asking for a time is switched off. You can switch it on under Site, in Hours and notice." : "Requests show here once your site is open."}</p>;
  const row = (x: Enquiry) => { const day = dateText(x.day, "en", { weekday: "long", day: "numeric", month: "long" }); return (
    <li key={x.id} className={x.done ? "done" : ""}>
      <div><h2>{x.name}</h2><p>{day}, {clockText(x.time, "en")}</p><p className="small">Asked on {new Date(x.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p></div>
      <div className="row"><a className="btn" href={`tel:${x.phone}`}>Call {showPhone(x.phone)}</a><a className="btn two" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${x.phone.slice(1)}?text=${encodeURIComponent(`Hello ${x.name}, about your request for ${day}, ${clockText(x.time, "en")}: `)}`}>WhatsApp</a>
        <button type="button" className="link" disabled={busy === x.id} onClick={() => mark(x.id, x.done ? "open" : "done")}>{x.done ? "Not done yet" : "Mark as done"}</button>
        {sure === x.id ? <button type="button" className="link danger" disabled={busy === x.id} onClick={() => mark(x.id, "delete")}>Delete for good</button> : <button type="button" className="link" onClick={() => setSure(x.id)}>Delete</button>}</div>
    </li>); };
  return (<><p className="err" role="alert">{err}</p><ul className="asks">{[...list.filter((x) => !x.done), ...list.filter((x) => x.done)].map(row)}</ul><p className="small">Requests are deleted by themselves after 90 days.</p></>);
}
