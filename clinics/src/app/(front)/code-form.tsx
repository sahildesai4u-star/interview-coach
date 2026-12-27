"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { send } from "@/components/api";
/** Email, then the code sent to it. Calls onDone once the person is signed in. */
export function CodeForm({ onDone, busyText, before, note }: { onDone: (go: string) => Promise<string | void> | void; busyText: string; before?: () => string | null; note?: string }) {
  const [email, setEmail] = useState(""), [sent, setSent] = useState(false), [code, setCode] = useState(""), [test, setTest] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (sent) box.current?.focus(); }, [sent]);
  async function ask(e?: FormEvent) {
    e?.preventDefault();
    const stop = before?.(); if (stop) return setErr(stop);
    setBusy(true); setErr("");
    const r = await send<{ testCode: string }>("/api/otp", { email });
    setBusy(false);
    if (r.error) return setErr(r.error);
    setSent(true); setTest(r.testCode || ""); setCode("");
  }
  async function check(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await send<{ go: string }>("/api/otp", { email, code });
    if (r.error) { setBusy(false); return setErr(r.error); }
    const bad = await onDone(r.go || "/my");
    if (bad) { setErr(bad); setBusy(false); }
  }
  if (!sent) return (
    <form onSubmit={ask} noValidate className="stack">
      <label>Email<input type="email" value={email} autoComplete="email" inputMode="email" onChange={(e) => setEmail(e.target.value)} />{note && <small>{note}</small>}</label>
      <button className="btn btn-primary" disabled={busy}>{busy ? "Sending the code" : "Send me a code"}</button>
      <p className="err" role="alert">{err}</p>
    </form>);
  return (
    <form onSubmit={check} noValidate className="stack">
      <label>6-digit code sent to {email}<input ref={box} className="otp" value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={6} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
      {test && <p className="testnote">Test copies send no email. Your code is <b>{test}</b>.</p>}
      <button className="btn btn-primary" disabled={busy || code.length !== 6}>{busy ? busyText : "Confirm"}</button>
      <p className="err" role="alert">{err}</p>
      <p><button type="button" className="link" onClick={() => setSent(false)}>Use another email</button> <button type="button" className="link" disabled={busy} onClick={() => ask()}>Send a new code</button></p>
    </form>);
}
