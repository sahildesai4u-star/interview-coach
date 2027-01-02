"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";

type Rzp = new (o: Record<string, unknown>) => { open: () => void };
function loadCheckout() {
  return new Promise<Rzp | null>((done) => {
    const w = window as unknown as { Razorpay?: Rzp };
    if (w.Razorpay) return done(w.Razorpay);
    const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => done(w.Razorpay || null); s.onerror = () => done(null); document.head.append(s);
  });
}
export function Autopay({ id, on, start, price, first, until, name, email, phone, test, off }: { id: string; on: boolean; start: boolean; price: string; first: string; until: string; name: string; email: string; phone: string; test: boolean; off: boolean }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [sure, setSure] = useState(false), router = useRouter(), url = `/api/clinic/${id}/plan`;
  // The browser keeps the rules of the page it first opened. Someone who came here without a full load (back and forward, say) would be refused the payment window.
  useEffect(() => {
    const first = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.name;
    if (start && !off && first && !new URL(first).pathname.startsWith("/c/")) location.reload();
  }, [start, off]);
  async function go() {
    setBusy(true); setErr("");
    const r = await send<{ kind: string; url: string; key: string; sub: string }>(url, { act: "start" });
    if (r.error) { setBusy(false); return setErr(r.error); }
    if (r.kind === "practice") return location.assign(r.url!);
    const R = await loadCheckout();
    if (!R) { setBusy(false); return setErr("The payment window couldn’t open. Please check your connection and try again."); }
    new R({ key: r.key, subscription_id: r.sub, name: "Proveo", description: `Website for ${name}, ${price} a month`, prefill: { email, contact: phone }, theme: { color: "#0b3ba7" },
      handler: async (x: Record<string, string>) => { const ok = await send(url, { act: "confirm", ...x }); setBusy(false); setErr(ok.error || ""); router.refresh(); },
      modal: { ondismiss: () => setBusy(false) } }).open();
  }
  async function stop() { setBusy(true); setErr(""); const r = await send(url, { act: "stop" }); setBusy(false); setSure(false); setErr(r.error || ""); router.refresh(); }
  return (<div className="autopay">
    {start && (off ? <p className="tell">Autopay isn’t switched on yet. Your site and your free days are not affected.</p> : <>
      <button type="button" className="btn big" disabled={busy} onClick={go}>{busy ? "Opening the payment window" : on ? "Set up Autopay again" : "Turn on Autopay"}</button>
      <p className="small">First payment: {first === "today" ? `${price} today` : `${price} on ${first}, nothing before that`}. To confirm your account, ₹5 or so may be taken now and given back. The payment window shows an end date about 10 years away, but you can stop any time.{test ? " This is a test, so no money moves." : ""}</p></>)}
    {on && (sure ? <div className="tell off"><p>Stop Autopay? {until ? `Your site stays open until ${until}. After that it pauses, and nothing is deleted.` : "Your paid days are over, so your site pauses right away. Nothing is deleted."}</p><div className="row"><button type="button" className="btn red" disabled={busy} onClick={stop}>{busy ? "Stopping" : "Stop Autopay"}</button><button type="button" className="btn two" onClick={() => setSure(false)}>Keep it on</button></div></div>
      : <button type="button" className="btn two" onClick={() => setSure(true)}>Stop Autopay</button>)}
    <p className="err" role="alert">{err}</p></div>);
}
export function Erase({ id, slug }: { id: string; slug: string }) {
  const [name, setName] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  return (<details className="erase"><summary>Delete this site</summary>
    <p>This stops Autopay and removes your site, photos and requests for good. The address becomes free for others. It can’t be undone.</p>
    <label className="f">Type {slug} to confirm<input value={name} autoCapitalize="none" onChange={(e) => setName(e.target.value)} /></label>
    <button type="button" className="btn red" disabled={busy || name.trim() !== slug} onClick={async () => { setBusy(true); const r = await send(`/api/clinic/${id}`, { act: "erase", name }); if (r.error) { setErr(r.error); setBusy(false); } else location.assign("/my"); }}>{busy ? "Deleting" : "Delete for good"}</button>
    <p className="err" role="alert">{err}</p></details>);
}
