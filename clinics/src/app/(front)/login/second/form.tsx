"use client";
import { useState } from "react";
import { send } from "@/components/api";
export function SecondForm({ email, next }: { email: string; next: string }) {
  const [code, setCode] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  return (<form className="stack" noValidate onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(""); const r = await send<{ go: string }>("/api/second", { act: "enter", code }); if (r.go) location.assign(next || r.go); else { setErr(r.error || ""); setBusy(false); } }}>
    <label>Code for {email}<input className="otp" value={code} autoFocus autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} maxLength={14} onChange={(e) => setCode(e.target.value)} /></label>
    <button className="btn btn-primary" disabled={busy || code.replace(/\s/g, "").length < 6}>{busy ? "Checking" : "Sign in"}</button><p className="err" role="alert">{err}</p>
    <p><button type="button" className="link" onClick={async () => { await send("/api/signout", {}); location.assign("/login"); }}>Use another email</button></p></form>);
}
