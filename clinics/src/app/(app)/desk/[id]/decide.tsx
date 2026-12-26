"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";
import type { Status } from "@/lib/types";
const TICKS = ["The registration number is in the council's public register, under this doctor’s name.", "I called the clinic’s phone number, and they confirmed this application.", "The site only informs. It has no praise, promises, offers or patient stories."];
export function Decide({ id, seen, status, held, approved, ready, name }: { id: string; seen: string; status: Status; held: boolean; approved: boolean; ready: boolean; name: string }) {
  const [t, setT] = useState([false, false, false]), [ask, setAsk] = useState<"" | "changes" | "decline" | "hold">(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), router = useRouter();
  async function go(act: string, ok: string) { setBusy(true); setMsg(""); const r = await send("/api/desk", { act, id, note, seen }); setBusy(false); setMsg(r.error || ok); if (!r.error) { setAsk(""); setNote(""); } router.refresh(); }
  const LABEL = { changes: ["What should the clinic change?", "Send this to the clinic"], decline: ["Why can’t we open this site? The clinic reads this.", "Decline the application"], hold: ["Why is the site going off? The clinic reads this.", "Switch the site off"] } as const;
  return (<section className="decide">
    {status === "review" && <fieldset><legend>Before patients see it</legend>{TICKS.map((x, i) => <label key={x} className="tick"><input type="checkbox" checked={t[i]} onChange={() => setT(t.map((v, j) => (j === i ? !v : v)))} /><span>{x}</span></label>)}</fieldset>}
    <div className="row">
      {status === "review" && <button type="button" className="btn" disabled={busy || !t.every(Boolean) || !ready} onClick={() => go("approve", `${name} is ${approved ? "updated" : "live. The 14 free days have started"}.`)}>{busy && !ask ? "Approving" : approved ? "Approve the changes" : "Approve and open the site"}</button>}
      {status === "review" && <button type="button" className="btn two" onClick={() => setAsk("changes")}>Ask for a change</button>}
      {!approved && status !== "declined" && <button type="button" className="link danger" onClick={() => setAsk("decline")}>Decline</button>}
      {approved && (held ? <button type="button" className="btn" disabled={busy} onClick={() => go("release", "The site is on again.")}>Switch the site on again</button> : <button type="button" className="link danger" onClick={() => setAsk("hold")}>Switch the site off</button>)}
    </div>
    {ask && <div className="stack"><label>{LABEL[ask][0]}<textarea rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} /></label><div className="row"><button type="button" className={ask === "changes" ? "btn" : "btn red"} disabled={busy || note.trim().length < 5} onClick={() => go(ask, "Done. The clinic has been told.")}>{LABEL[ask][1]}</button><button type="button" className="btn two" onClick={() => setAsk("")}>Cancel</button></div></div>}
    <p role="status" className="reply">{msg}</p></section>);
}
/** For a clinic that has lost its phone and its paper codes. */
export function SecondOff({ id }: { id: string }) {
  const [sure, setSure] = useState(false), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  return (<details className="quiet"><summary>The clinic can’t get past its authenticator</summary><p>Call the clinic’s own phone number and make sure it is them. Then switch the second step off. They are told by email, and can add it again.</p><label className="tick"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /><span>I called their number and spoke to them.</span></label><button type="button" className="btn red" disabled={!sure || busy} onClick={async () => { setBusy(true); const r = await send("/api/desk", { act: "second-off", id }); setBusy(false); setMsg(r.error || "Done. They can sign in with their email again."); }}>Switch their authenticator off</button><p role="status" className="reply">{msg}</p></details>);
}
