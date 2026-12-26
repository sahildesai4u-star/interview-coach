"use client";
import { useState } from "react";
import { send } from "@/components/api";
export function Pick({ next }: { next: string }) {
  const [own, setOwn] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState("");
  async function go(email: string) { setBusy(email); setErr(""); const r = await send<{ go: string }>("/api/test", { act: "google", email, next }); if (r.go) location.assign(r.go); else { setErr(r.error || ""); setBusy(""); } }
  return (<><ul className="accounts">{[["Sunrise Family Clinic", "demo-clinic@example.com"], ["A new clinic", "new-clinic@example.com"]].map(([n, e]) => <li key={e}><button type="button" disabled={Boolean(busy)} onClick={() => go(e)}><b>{n}</b><span>{busy === e ? "Signing in" : e}</span></button></li>)}</ul>
    <form className="join small" onSubmit={(e) => { e.preventDefault(); void go(own); }}><input type="email" aria-label="Another made-up email" placeholder="another@example.com" value={own} onChange={(e) => setOwn(e.target.value)} /><button className="btn two" disabled={Boolean(busy) || !own}>Use it</button></form><p className="err" role="alert">{err}</p><p><a href="/login">Back</a></p></>);
}
