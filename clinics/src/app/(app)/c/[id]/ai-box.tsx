"use client";
import { useRef, useState, type ChangeEvent } from "react";
import type { Change } from "@/lib/diff";
import { shrink } from "@/components/picture";

type Pic = { type: string; data: string };
export type AiEnd = { error?: string; reply?: string; did?: Change[] };
type Ai = (b: { mode: "build" | "edit"; text: string; pictures?: Pic[] }) => Promise<AiEnd>;

function usePics() {
  const [pics, setPics] = useState<Pic[]>([]), [err, setErr] = useState("");
  async function add(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files || [])]; e.target.value = ""; setErr("");
    for (const f of files.slice(0, 3 - pics.length)) {
      const url = (await shrink(f, 1700, "image/jpeg", 0.8)) || "";
      if (!url || url.length > 1_850_000) { setErr("One photo couldn’t be read. Please use a JPG or PNG."); continue; }
      setPics((p) => (p.length >= 3 ? p : [...p, { type: "image/jpeg", data: url.slice(url.indexOf(",") + 1) }]));
    }
  }
  return { pics, add, err, clear: () => setPics([]), drop: (i: number) => setPics((p) => p.filter((_, n) => n !== i)) };
}
function Pics({ p, label }: { p: ReturnType<typeof usePics>; label: string }) {
  return (<div className="pics">{p.pics.map((x, i) => <figure key={i}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`data:${x.type};base64,${x.data}`} alt={`Photo ${i + 1}`} /><button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => p.drop(i)}>×</button></figure>)}
    {p.pics.length < 3 && <label className="addpic"><input type="file" accept="image/*" multiple onChange={p.add} /><span>{label}</span></label>}{p.err && <p className="err" role="alert">{p.err}</p>}</div>);
}

const ASK = ["What do you treat, and for whom?", "Which days and hours are you open?", "What do you charge?", "Full address, and a landmark", "Degrees and registration number"];
const EXAMPLE = (area: string) => `We are a family clinic in ${area || "Nerul"}. We treat fever, cough, sugar, blood pressure and give vaccines.\n\nOpen Monday to Saturday, 9:30 to 1 and 5:30 to 9. Sunday morning 10 to 12:30.\n\nFirst visit 400, follow-up within 7 days 200, ECG 350, dressing 150, sugar test 60.\n\nAddress: `;
export function FirstBuild({ ai, area, skip, busy }: { ai: Ai; area: string; skip: () => void; busy: boolean }) {
  const [text, setText] = useState(""), [err, setErr] = useState(""), p = usePics();
  async function go() {
    if (text.trim().length < 20 && !p.pics.length) return setErr("Write a line or two, or add a photo of your rate board.");
    setErr(""); const r = await ai({ mode: "build", text, pictures: p.pics }); if (r.error) setErr(r.error);
  }
  return (
    <div className="firstbuild">
      <h1>Tell us about your clinic</h1>
      <p>Write it the way you would say it on the phone, in any language. Or send a photo of your rate board or visiting card.</p>
      <ul className="hints">{ASK.map((x) => <li key={x}>{x}</li>)}</ul>
      <label className="sr" htmlFor="told">About your clinic</label>
      <textarea id="told" rows={7} maxLength={7000} value={text} disabled={busy} onChange={(e) => setText(e.target.value)} />
      {!text && <button type="button" className="link" onClick={() => setText(EXAMPLE(area.split(",")[0]))}>Start from an example</button>}
      <Pics p={p} label="Add a photo of your rate board or card" />
      <p className="small">Please don’t send anything with a patient’s name on it.</p>
      <button type="button" className="btn" disabled={busy} onClick={go}>{busy ? "Building your site" : "Build my site"}</button>
      <p className="err" role="alert">{err}</p>
      <button type="button" className="link" disabled={busy} onClick={skip}>I’d rather fill it in by hand</button>
    </div>);
}

const short = (s: string) => (s.length > 110 ? `${s.slice(0, 108)}…` : s);
const IDEAS = ["We are closed on 26 January", "Make the first line simpler", "Add blood tests at home to the services", "Show the evening design"];
export function AskAi({ ai, questions, clear }: { ai: Ai; questions: string[]; clear: () => void }) {
  const [text, setText] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [reply, setReply] = useState(""), [did, setDid] = useState<Change[]>([]), p = usePics(), box = useRef<HTMLTextAreaElement>(null);
  async function go() {
    if (text.trim().length < 3 && !p.pics.length) { setErr("Write what to change."); return box.current?.focus(); }
    setBusy(true); setErr(""); setReply(""); setDid([]);
    const q = questions.length ? `You had asked: ${questions.join(" / ")}\nThe clinic answers: ` : "";
    const r = await ai({ mode: "edit", text: `${q}${text || "Use the photo to bring the site up to date."}`, pictures: p.pics });
    setBusy(false);
    if (r.error) return setErr(r.error);
    setReply(r.reply || "Done."); setDid(r.did || []); setText(""); p.clear(); clear();
  }
  return (
    <div className="askai">
      {questions.length > 0 ? <><h2>Your site is ready to look at. A few things are missing:</h2><ul>{questions.map((q) => <li key={q}>{q}</li>)}</ul></> : <h2>Ask for a change</h2>}
      <label className="sr" htmlFor="chg">{questions.length ? "Your answers" : "What to change"}</label>
      <textarea ref={box} id="chg" rows={questions.length ? 4 : 2} maxLength={1500} value={text} disabled={busy} placeholder={questions.length ? "Answer in any language" : "In any language, for example: follow-up is now 250"} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void go(); }} />
      {!text && !questions.length && !reply && <div className="ideas">{IDEAS.map((x) => <button key={x} type="button" disabled={busy} onClick={() => { setText(x); box.current?.focus(); }}>{x}</button>)}</div>}
      <Pics p={p} label="Add a photo" />
      <div className="row"><button type="button" className="btn" disabled={busy} onClick={go}>{busy ? "Making the change" : questions.length ? "Add my answers" : "Change it"}</button>{questions.length > 0 && <button type="button" className="link" onClick={clear}>Skip these</button>}</div>
      <p className="reply" role="status">{reply}</p>
      {did.length > 0 && <ul className="did" aria-label="What changed">{did.map((x, i) => <li key={i}><b>{x.what}</b>{x.was && <del>{short(x.was)}</del>}{x.now ? <ins>{short(x.now)}</ins> : <i>Removed</i>}</li>)}</ul>}<p className="err" role="alert">{err}</p>
    </div>);
}
