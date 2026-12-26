"use client";
import { useState } from "react";
import { sendRequest } from "@/lib/client/send-request";
import { toast } from "./toast";
import { Pill } from "./ui";
type Step = { name: string; ok: boolean; ms: number; out: unknown };
export function RunCheck() {
  const [busy, setBusy] = useState(false), [steps, setSteps] = useState<Step[] | null>(null);
  return (<>
    <button type="button" className="btn" disabled={busy} aria-busy={busy} onClick={async () => { setBusy(true); setSteps(null); const r = await sendRequest("/api/admin/health", { method: "POST" }), d = (await r.json().catch(() => ({}))) as { steps?: Step[]; error?: string }; setBusy(false); if (r.ok && d.steps) setSteps(d.steps); else toast(d.error || "The check couldn't run.", true); }}>Try them now</button>
    {steps && <ul className="line" style={{ marginTop: 16 }}>{steps.map((s) => <li key={s.name}><Pill tone={s.ok ? "good" : "bad"}>{s.ok ? "Works" : "Failed"}</Pill> {s.name}<small>{(s.ms / 1000).toFixed(1)} s</small><details><summary className="small quiet" style={{ cursor: "pointer" }}>See its answer</summary><pre className="small scroll" style={{ whiteSpace: "pre-wrap", maxHeight: 260, overflow: "auto" }}>{JSON.stringify(s.out, null, 2)}</pre></details></li>)}</ul>}
  </>);
}
export function EmailSetup() {
  const [busy, setBusy] = useState(false);
  return <button type="button" className="btn" disabled={busy} aria-busy={busy} onClick={async () => { setBusy(true); const r = await sendRequest("/api/admin/email-setup", { method: "POST" }), d = (await r.json().catch(() => ({}))) as { message?: string; error?: string }; setBusy(false); toast(r.ok ? d.message || "Connected" : d.error || "This didn't work.", !r.ok); }}>Connect incoming email</button>;
}
