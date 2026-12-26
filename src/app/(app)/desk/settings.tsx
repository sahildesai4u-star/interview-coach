"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";
export function DeskSettings({ price, set, accepting, pay, test }: { price: number; set: boolean; accepting: boolean; pay: string; test: boolean }) {
  const [p, setP] = useState(String(price)), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), router = useRouter();
  async function go(body: object, ok: string) { setBusy(true); const r = await send("/api/desk", body); setBusy(false); setMsg(r.error || ok); router.refresh(); }
  return (<section className="setts"><h2>Settings</h2>
    <form onSubmit={(e) => { e.preventDefault(); void go({ act: "price", price: Number(p) }, "Saved. New Autopay sign-ups use this price. Sites already paying keep theirs."); }}>
      <label className="f">Monthly price in rupees<input inputMode="numeric" value={p} maxLength={5} onChange={(e) => setP(e.target.value.replace(/\D/g, ""))} /><small>{set ? "You have set this price." : "A suggestion, not set by you yet. The public page shows no price until you save one."}</small></label>
      <button className="btn two" disabled={busy}>Save the price</button></form>
    <label className="tick"><input type="checkbox" checked={accepting} disabled={busy} onChange={(e) => void go({ act: "accepting", accepting: e.target.checked }, e.target.checked ? "People can build now." : "Building is closed. People can still leave their name.")} /><span>People can build a site. When this is off, they can only leave their name.</span></label>
    <p>{pay}</p>{test && <button type="button" className="btn two" disabled={busy} onClick={async () => { setBusy(true); const r = await send("/api/test", { act: "seed" }); setBusy(false); setMsg(r.error || "Done. The samples are as they were at the start."); router.refresh(); }}>Start the samples again</button>}<p role="status" className="reply">{msg}</p></section>);
}
