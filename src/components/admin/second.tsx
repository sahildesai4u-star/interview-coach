"use client";
import { useEffect, useState, type ReactNode } from "react";
import { sendRequest } from "@/lib/client/send-request";
import { toast } from "./toast";

type R = { ok?: boolean; error?: string; secret?: string; qr?: string; paper?: string[] | boolean; go?: string; say?: string };
export async function second(act: string, code = ""): Promise<R> {
  const r = await sendRequest("/api/admin/second", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act, code }) });
  return (await r.json().catch(() => ({ error: "This didn't work. Please try again." }))) as R;
}
export function CodeForm({ act, yes, paper, done, children, cancel }: { act: string; yes: string; paper?: boolean; done: (r: R) => void; children?: ReactNode; cancel?: () => void }) {
  const [code, setCode] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [byPaper, setByPaper] = useState(false), n = code.replace(/\s/g, "");
  const go = async (c: string) => { setBusy(true); setError(""); const r = await second(act, c); setBusy(false); if (r.error) { setError(r.error); setCode(""); } else done(r); };
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); void go(n); }}>
      {children}
      <label className="field"><span>{byPaper ? "One of your paper codes" : "The 6 numbers on your phone now"}</span>
        <input className="code" value={code} autoFocus autoComplete="one-time-code" inputMode={byPaper ? "text" : "numeric"} maxLength={byPaper ? 11 : 6} style={byPaper ? { letterSpacing: ".1em" } : undefined} onChange={(e) => { const v = byPaper ? e.target.value : e.target.value.replace(/\D/g, ""); setCode(v); if (!byPaper && v.length === 6 && !busy) void go(v); }} />
      </label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="acts"><button className="btn main" disabled={busy || n.length < 6} aria-busy={busy}>{yes}</button>{cancel && <button type="button" className="btn" onClick={cancel}>Go back</button>}{paper && <button type="button" className="link" onClick={() => { setByPaper(!byPaper); setCode(""); setError(""); }}>{byPaper ? "Use the app instead" : "I don't have my phone"}</button>}</div>
    </form>
  );
}
export function SetUp({ done }: { done: () => void }) {
  const [x, setX] = useState<R | null>(null), [paper, setPaper] = useState<string[] | null>(null);
  useEffect(() => { void second("begin").then(setX); }, []);
  if (paper) return <Paper codes={paper} done={done} />;
  if (x?.error) return <p className="err">{x.error}</p>;
  return (
    <div className="setup">
      {x?.qr ? <div className="qr" role="img" aria-label="Square code to scan with an authenticator app" dangerouslySetInnerHTML={{ __html: x.qr }} /> : <div className="qr" style={{ height: 196 }} aria-busy="true" />}
      <ol className="steps"><li>Install <b>Google Authenticator</b> or any authenticator app on your phone.</li><li>In the app, press + and scan this square.{x?.secret && <><br /><span className="hint">On this same phone? Copy this key into the app: </span><button type="button" className="link key" onClick={() => { void navigator.clipboard?.writeText(x.secret!); toast("Key copied"); }}>{x.secret.match(/.{1,4}/g)!.join(" ")}</button></>}</li><li>Type the 6 numbers it shows.</li></ol>
      <div style={{ gridColumn: "1 / -1" }}><CodeForm act="on" yes="Turn it on" done={(r) => setPaper((r.paper as string[]) || [])} /></div>
    </div>
  );
}
export function Paper({ codes, done }: { codes: string[]; done: () => void }) {
  const [kept, setKept] = useState(false);
  return (
    <div className="form">
      <p><b>Write these 8 codes on paper, or print them.</b> Each one lets you in once if you lose your phone. They are shown only now.</p>
      <div className="paper">{codes.map((c) => <span key={c}>{c}</span>)}</div>
      <label className="check"><input type="checkbox" checked={kept} onChange={(e) => setKept(e.target.checked)} /><span>I have kept them somewhere safe</span></label>
      <div className="acts"><button type="button" className="btn main" disabled={!kept} onClick={done}>Done</button><button type="button" className="btn" onClick={() => { void navigator.clipboard?.writeText(codes.join("\n")); toast("Codes copied"); }}>Copy them</button></div>
    </div>
  );
}
