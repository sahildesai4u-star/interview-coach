"use client";
import { useState } from "react";
import { send } from "@/components/api";
import type { Clinic } from "@/lib/types";
type T = Clinic["talk"];
const when = (at: number) => new Date(at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export function Talk({ id, first, me }: { id: string; first: T; me: "clinic" | "proveo" }) {
  const [list, setList] = useState(first), [text, setText] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  return (<div className="talk">
    {list.length ? <ol aria-live="polite">{list.map((x, i) => <li key={`${x.at}${i}`} className={x.from === me ? "mine" : ""}><b>{x.from === me ? "You" : x.from === "clinic" ? "The clinic" : "Proveo"}</b><p>{x.text}</p><small>{when(x.at)}</small></li>)}</ol> : <p className="empty">No messages yet.</p>}
    <form className="stack" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(""); const r = await send<{ talk: T }>(`/api/clinic/${id}`, { act: "message", text }); setBusy(false); if (r.talk) { setList(r.talk); setText(""); } else setErr(r.error || ""); }}>
      <label>{me === "clinic" ? "Write to Proveo" : "Answer the clinic"}<textarea rows={4} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button className="btn" disabled={busy || text.trim().length < 2}>{busy ? "Sending" : "Send"}</button><p className="err" role="alert">{err}</p></form></div>);
}
