"use client";
import { useState } from "react";
import { send } from "@/components/api";
import { TRADE } from "@/lib/trades";
import { TRADES } from "@/lib/types";
/** Shown on test copies only. */
export function TestStrip() {
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  async function role(act: string, trade?: string) { setBusy(act); setErr(""); const r = await send<{ go: string }>("/api/test", { act, trade }); if (r.go) location.assign(r.go); else { setErr(r.error || ""); setBusy(""); } }
  return (
    <aside className="tstrip" aria-label="Test copy">
      <p><b>Test copy.</b> No real money, no real WhatsApp, and no email to any business.</p>
      <div><span>Try as</span>
        <a href="/">Visitor</a>
        <button type="button" disabled={Boolean(busy)} onClick={() => role("role-clinic")}>{busy === "role-clinic" ? "Opening" : "Owner"}</button>
        <button type="button" disabled={Boolean(busy)} onClick={() => role("role-proveo")}>{busy === "role-proveo" ? "Opening" : "Proveo"}</button>
        <select aria-label="Build a made-up business from the start" value="" disabled={Boolean(busy)} onChange={(e) => role("blank", e.target.value)}><option value="">{busy === "blank" ? "Opening" : "Build a new one"}</option>{TRADES.map((t) => <option key={t} value={t}>{TRADE[t].label}</option>)}</select></div>
      {err && <p role="alert">{err}</p>}
    </aside>);
}
