"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";
/** The switch between approval and the free days. Only the owner can press it, on the day they choose. */
export function TurnOn({ id, owner, days, address, url }: { id: string; owner: boolean; days: number; address: string; url: string }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [on, setOn] = useState(""), router = useRouter();
  async function go() { setBusy(true); setErr(""); const r = await send<{ day: string }>(`/api/clinic/${id}`, { act: "turn-on" }); setBusy(false); if (r.error) return setErr(r.error); setOn(r.day || "now"); router.refresh(); }
  if (on) return <div className="switchon up" role="status"><h2>Your shutter is up</h2><p>{address} is open to everyone. {on !== "now" && <>Your free days run until <b>{on}</b>.</>}</p><a className="btn yellow" href={url} target="_blank" rel="noopener">See it live</a></div>;
  return (<div className="switchon"><h2>Approved. Turn it on when you’re ready</h2><p>Your {days} free days start when you press this, and not before. Nobody can see the site until then.</p>
    <button type="button" className="btn yellow big" disabled={busy || !owner} onClick={go}>{busy ? "Rolling up the shutter" : "Turn my site on"}</button>{!owner && <p className="small">Only the owner can press this.</p>}<p className="err" role="alert">{err}</p></div>);
}
