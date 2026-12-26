"use client";
import { useState } from "react";
import { Act, useAct } from "./act";
import { SiteNotice, type Notice } from "@/components/site-notice";
type B = { text: string; link: string; linkLabel: string; tone: string; who: string; till: string };
/** Writes the notice with the real thing shown above the boxes, exactly as visitors will see it. */
export function BannerForm({ b, up, locked }: { b: B; up: boolean; locked: boolean }) {
  const [v, setV] = useState<B>({ text: b.text, link: b.link, linkLabel: b.linkLabel, tone: b.tone, who: b.who, till: b.till }), { run, busy } = useAct(), [error, setError] = useState(""), set = (k: keyof B) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const seg = (k: "tone" | "who", label: string, of: [string, string][]) => <div className="field"><span>{label}</span><div className="seg" role="group" aria-label={label}>{of.map(([x, l]) => <button type="button" key={x} aria-pressed={v[k] === x} onClick={() => setV({ ...v, [k]: x })}>{l}</button>)}</div></div>;
  return (
    <form className="form" onSubmit={async (e) => { e.preventDefault(); setError(""); const r = await run("notice.save", { ...v }, true); if (r.error) setError(r.error); }}>
      <div><span className="hint">How it looks on the site</span><div inert style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", marginTop: 5 }}><SiteNotice notice={{ text: v.text || "Your notice appears here", link: v.link, linkLabel: v.linkLabel || "Read more", tone: v.tone, who: "all" } as Notice} employer={false} /></div></div>
      <label className="field"><span>Notice</span><input value={v.text} onChange={set("text")} maxLength={180} disabled={locked} required /><small>{180 - v.text.length} letters left</small></label>
      <div className="two"><label className="field"><span>Link (if any)</span><input value={v.link} onChange={set("link")} placeholder="/pricing" disabled={locked} /></label><label className="field"><span>Words on the link</span><input value={v.linkLabel} onChange={set("linkLabel")} maxLength={40} placeholder="Read more" disabled={locked} /></label></div>
      <div className="two">{seg("tone", "Kind of news", [["note", "News"], ["good", "Good news"], ["warn", "Warning"]])}{seg("who", "Who sees it", [["all", "Everyone"], ["candidates", "Candidates"], ["employers", "Employers"]])}</div>
      <label className="field" style={{ maxWidth: 320 }}><span>Take it down by itself</span><input type="datetime-local" value={v.till} onChange={set("till")} disabled={locked} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      {!locked && <div className="acts"><button className="btn main" disabled={busy || v.text.trim().length < 3} aria-busy={busy}>{up ? "Update the notice" : "Put it on the site"}</button>{up && <Act act="notice.off" className="btn bad">Take it down</Act>}</div>}
    </form>
  );
}
