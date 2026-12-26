"use client";
import { useRef, useState } from "react";
import { useAct } from "./act";
/** The answer box of a ticket: a saved answer drops in, and one press sends it. */
export function Reply({ id, saved, email, done }: { id: string; saved: { id: string; title: string; body: string }[]; email: string | null; done: boolean }) {
  const { run, busy } = useAct(), [text, setText] = useState(""), box = useRef<HTMLTextAreaElement>(null);
  const send = async (status: string) => { const r = await run("ticket.reply", { id, body: text, status }); if (!r.error) setText(""); };
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); void send("in_progress"); }}>
      <label className="field"><span>Your answer</span><textarea ref={box} rows={5} value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} placeholder={email ? `Goes to ${email} by email` : "They have no email address"} /></label>
      {saved.length > 0 && <div className="acts">{saved.map((s) => <button type="button" key={s.id} className="btn slim" onClick={() => { setText((t) => (t ? `${t}\n\n` : "") + s.body); box.current?.focus(); }}>{s.title}</button>)}</div>}
      <div className="acts"><button className="btn main" disabled={busy || text.trim().length < 2} aria-busy={busy}>Send answer</button><button type="button" className="btn" disabled={busy} onClick={() => send(done ? "in_progress" : "resolved")}>{done ? "Open again" : text.trim() ? "Send and mark done" : "Mark done"}</button></div>
    </form>
  );
}
