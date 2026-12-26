"use client";
import { useId, useState } from "react";
import { Act, useAct } from "./act";
/** One piece of wording, with what people will read right beside it. */
export function WordingBox({ id, label, first, own, fill, long, locked }: { id: string; label: string; first: string; own: string; fill: Record<string, string>; long: boolean; locked: boolean }) {
  const now = own || first, [v, setV] = useState(now), [error, setError] = useState(""), { run, busy } = useAct(), box = useId();
  const shown = v.replace(/\{(\w+)\}/g, (a, k: string) => fill[k] ?? a);
  return (
    <form className="two" onSubmit={async (e) => { e.preventDefault(); setError(""); const r = await run("wording.save", { key: id, text: v }, true); if (r.error) setError(r.error); }}>
      <div className="field"><label htmlFor={box}>{label}</label>{long ? <textarea id={box} rows={6} value={v} onChange={(e) => setV(e.target.value)} maxLength={1500} disabled={locked} /> : <input id={box} value={v} onChange={(e) => setV(e.target.value)} maxLength={300} disabled={locked} />}
        {Object.keys(fill).length > 0 && <small>{Object.entries(fill).map(([k, x]) => `{${k}} is filled in as “${x.trim()}”${x.startsWith(" ") ? ", with the space before it" : ""}.`).join(" ")}</small>}{error && <p className="err" role="alert">{error}</p>}
        {!locked && <div className="acts"><button className="btn main slim" disabled={busy || v.trim() === now.trim() || !v.trim()} aria-busy={busy}>Save</button>{own && <Act act="wording.reset" data={{ key: id }} className="btn slim" ask={{ title: "Go back to the first wording?", text: first, yes: "Go back to it" }}>First wording</Act>}</div>}</div>
      <div className="field"><span className="quiet" style={{ fontWeight: 400 }}>What people read</span><p style={{ whiteSpace: "pre-wrap", background: "var(--well)", border: "1px solid var(--hair)", borderRadius: 10, padding: "11px 14px" }}>{shown}</p></div>
    </form>
  );
}
