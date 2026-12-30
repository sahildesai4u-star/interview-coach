"use client";
import { useState } from "react";
import { send } from "@/components/api";
export function Approve({ id }: { id: string }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  return (<><div className="row"><button type="button" className="btn big" disabled={busy} onClick={async () => { setBusy(true); const r = await send(`/api/clinic/${id}/plan`, { act: "practice-approve" }); if (r.error) { setErr(r.error); setBusy(false); } else location.assign(`/c/${id}/plan`); }}>{busy ? "Approving" : "Approve in practice"}</button><a className="btn two" href={`/c/${id}/plan`}>Cancel</a></div><p className="err" role="alert">{err}</p></>);
}
