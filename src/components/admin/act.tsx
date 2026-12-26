"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";
import { toast } from "./toast";

export type ActReply = { say?: string; go?: string; error?: string; [k: string]: unknown };
/** Asks the server to do one thing. Every change in the admin goes through here, and every one is checked again on the server. */
export async function doAct(act: string, data: Record<string, unknown> = {}): Promise<ActReply> {
  const r = await sendRequest("/api/admin/do", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act, ...data }) });
  const d = (await r.json().catch(() => ({}))) as ActReply;
  if (r.status === 401 && typeof d.go === "string") window.location.href = d.go;
  return r.ok ? d : { ...d, error: d.error || "This didn't work. Please try again." };
}
export function useAct() {
  const router = useRouter(), [busy, setBusy] = useState(false);
  async function run(act: string, data: Record<string, unknown> = {}, quiet = false) {
    setBusy(true);
    const r = await doAct(act, data);
    setBusy(false);
    if (r.error) { if (!quiet) toast(r.error, true); return r; }
    if (r.say) toast(r.say);
    if (r.go) router.push(r.go); else router.refresh();
    return r;
  }
  return { run, busy };
}

export type Field = { name: string; label: string; type?: "text" | "area" | "number" | "select" | "date" | "datetime-local" | "choice" | "check" | "email"; value?: string | number | boolean; options?: [string, string][]; hint?: string; need?: boolean; min?: number | string; max?: number | string; long?: number; rows?: number; place?: string };
export type Ask = { title: string; text?: ReactNode; points?: string[]; fields?: Field[]; /** The person types this word before the button works. */ word?: string; yes: string; tone?: "main" | "bad" | "good" };

/** A button that does one thing. With `ask`, a window first says what will happen. */
export function Act({ act, data, children, ask, className = "btn", disabled, title }: { act: string; data?: Record<string, unknown>; children: ReactNode; ask?: Ask; className?: string; disabled?: boolean; title?: string }) {
  const box = useRef<HTMLDialogElement>(null), { run, busy } = useAct(), [open, setOpen] = useState(false);
  if (!ask) return <button type="button" className={className} title={title} disabled={disabled || busy} aria-busy={busy} onClick={() => run(act, data)}>{children}</button>;
  return (<>
    <button type="button" className={className} title={title} disabled={disabled} onClick={() => { setOpen(true); requestAnimationFrame(() => box.current?.showModal()); }}>{children}</button>
    {open && <dialog ref={box} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget && !busy) e.currentTarget.close(); }} aria-label={ask.title}><Window ask={ask} busy={busy} close={() => box.current?.close()} go={async (v) => { const r = await run(act, { ...data, ...v }, true); if (r.error) return r.error; box.current?.close(); return ""; }} /></dialog>}
  </>);
}
function Window({ ask, busy, close, go }: { ask: Ask; busy: boolean; close: () => void; go: (v: Record<string, unknown>) => Promise<string> }) {
  const [error, setError] = useState(""), [word, setWord] = useState(""), id = useId();
  return (
    <form className="win" onSubmit={async (e) => { e.preventDefault(); setError(""); setError(await go(read(e.currentTarget, ask.fields || []))); }}>
      <h2>{ask.title}</h2>
      {ask.text && <p>{ask.text}</p>}
      {ask.points && <ul className="points">{ask.points.map((p) => <li key={p}>{p}</li>)}</ul>}
      {ask.fields?.map((f) => <Input key={f.name} f={f} id={`${id}-${f.name}`} />)}
      {ask.word && <label className="field"><span>Type {ask.word} to go on</span><input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>}
      {error && <p className="err" role="alert">{error}</p>}
      <div className="acts"><button type="button" className="btn" onClick={close} disabled={busy}>Go back</button><button className={`btn main ${ask.tone === "bad" ? "bad" : ask.tone === "good" ? "good" : ""}`} aria-busy={busy} disabled={busy || Boolean(ask.word && word.trim().toUpperCase() !== ask.word.toUpperCase())}>{ask.yes}</button></div>
    </form>
  );
}
export function read(form: HTMLFormElement, fields: Field[]) {
  const d = new FormData(form);
  return Object.fromEntries(fields.map((f) => [f.name, f.type === "check" ? d.get(f.name) === "on" : f.type === "number" ? (d.get(f.name) === "" ? null : Number(d.get(f.name))) : String(d.get(f.name) ?? "")]));
}
export function Input({ f, id }: { f: Field; id: string }) {
  const p = { id, name: f.name, required: f.need, defaultValue: typeof f.value === "boolean" ? undefined : f.value, placeholder: f.place };
  if (f.type === "check") return <label className="check"><input type="checkbox" name={f.name} defaultChecked={Boolean(f.value)} required={f.need} /><span>{f.label}{f.hint && <><br /><span className="hint">{f.hint}</span></>}</span></label>;
  if (f.type === "choice") return <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ marginBottom: 5 }}>{f.label}</legend><div className="seg">{f.options!.map(([v, l]) => <label key={v}><input type="radio" name={f.name} value={v} defaultChecked={String(f.value ?? f.options![0][0]) === v} />{l}</label>)}</div>{f.hint && <small>{f.hint}</small>}</fieldset>;
  return <div className="field"><label htmlFor={id}>{f.label}</label>{f.type === "area" ? <textarea {...p} rows={f.rows || 4} maxLength={f.long || 2000} /> : f.type === "select" ? <select {...p}>{f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : <input {...p} type={f.type || "text"} min={f.min} max={f.max} maxLength={f.long || 300} inputMode={f.type === "number" ? "numeric" : undefined} />}{f.hint && <small>{f.hint}</small>}</div>;
}

/** A form that stays on the page. Its button wakes up when something has changed. */
export function Form({ act, data, fields, yes = "Save", children, two }: { act: string; data?: Record<string, unknown>; fields: Field[]; yes?: string; children?: ReactNode; two?: boolean }) {
  const { run, busy } = useAct(), [dirty, setDirty] = useState(false), [error, setError] = useState(""), id = useId();
  return (
    <form className="form" onChange={() => setDirty(true)} onSubmit={async (e) => { e.preventDefault(); setError(""); const r = await run(act, { ...data, ...read(e.currentTarget, fields) }, true); if (r.error) setError(r.error); else setDirty(false); }}>
      <div className={two ? "two" : "form"}>{fields.map((f) => <Input key={f.name} f={f} id={`${id}-${f.name}`} />)}</div>
      {children}{error && <p className="err" role="alert">{error}</p>}
      <div className="acts"><button className="btn main" disabled={!dirty || busy} aria-busy={busy}>{yes}</button></div>
    </form>
  );
}
/** An on and off switch. It moves at once and goes back if the server says no. */
export function Toggle({ on, act, data, label, disabled, ask }: { on: boolean; act: string; data?: Record<string, unknown>; label: string; disabled?: boolean; /** Shown before turning off. */ ask?: Ask }) {
  const { run, busy } = useAct(), [now, setNow] = useState<boolean | null>(null), box = useRef<HTMLDialogElement>(null), shown = now ?? on;
  const go = async (v: Record<string, unknown> = {}) => { setNow(!on); const r = await run(act, { ...data, ...v, on: !on }, Boolean(ask && on)); setNow(null); return r.error || ""; };
  return (<>
    <button type="button" className="toggle" role="switch" aria-checked={shown} aria-label={label} disabled={disabled || busy} onClick={() => (ask && on ? box.current?.showModal() : void go())} />
    {ask && <dialog ref={box} aria-label={ask.title} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}><Window ask={ask} busy={busy} close={() => box.current?.close()} go={async (v) => { const e = await go(v); if (!e) box.current?.close(); return e; }} /></dialog>}
  </>);
}
