"use client";
import { useState } from "react";
import { Act, useAct } from "./act";
/** The checks for this kind of business. Approve wakes up when all of them are ticked. */
export function SiteDecide({ id, seen, name, checks, must, approved, boss }: { id: string; seen: string; name: string; checks: string[]; must: string[]; approved: boolean; boss: boolean }) {
  const [t, setT] = useState<boolean[]>(checks.map(() => false)), { run, busy } = useAct(), left = t.filter((x) => !x).length;
  return (
    <div className="decide">
      <ul className="ticklist">{checks.map((c, i) => <li key={c}><label className="check"><input type="checkbox" checked={t[i]} onChange={() => setT((v) => v.map((x, j) => (j === i ? !x : x)))} /><span>{c}</span></label></li>)}</ul>
      {must.length > 0 && <div className="say" data-tone="bad"><b>The owner has to fix {must.length === 1 ? "this" : "these"} first</b><ul>{must.map((m) => <li key={m}>{m}</li>)}</ul></div>}
      <div className="acts">
        {boss && <button type="button" className="btn good" disabled={busy || left > 0 || must.length > 0} aria-busy={busy} onClick={() => run("web.approve", { id, seen })}>{approved ? "Approve the changes" : "Approve the site"}</button>}
        <Act act="web.changes" data={{ id }} ask={{ title: "Ask for a change", text: `${name} gets your words by email, and sees them on their own page.`, fields: [{ name: "note", label: "What should they change?", type: "area", need: true, long: 600, rows: 5, value: must.length ? must.join("\n") : "" }], yes: "Send it" }}>Ask for a change</Act>
        {boss && !approved && <Act act="web.decline" data={{ id }} className="btn bad" ask={{ title: `Decline ${name}?`, points: ["The site never opens", "They read your reason by email", "Nothing they made is deleted"], fields: [{ name: "note", label: "Why? They read this", type: "area", need: true, long: 600, rows: 3 }], yes: "Decline", tone: "bad" }}>Decline</Act>}
      </div>
      <p className="hint">{!boss ? "Only a super admin can approve or decline." : left ? `${left} check${left > 1 ? "s" : ""} to go before you can approve.` : approved ? "The new version replaces the open one at once." : "They get an email, and turn the site on themselves. The free days start then."}</p>
    </div>
  );
}
/** The answer to an owner, sent by email and kept on their page. */
export function SiteWrite({ id }: { id: string }) {
  const { run, busy } = useAct(), [text, setText] = useState("");
  return (
    <form className="form" onSubmit={async (e) => { e.preventDefault(); const r = await run("web.message", { id, note: text }); if (!r.error) setText(""); }}>
      <label className="field"><span>Write to the owner</span><textarea rows={3} value={text} maxLength={1500} onChange={(e) => setText(e.target.value)} placeholder="Goes out by email, and shows on their page" /></label>
      <div className="acts"><button className="btn main" disabled={busy || text.trim().length < 2} aria-busy={busy}>Send</button></div>
    </form>
  );
}
