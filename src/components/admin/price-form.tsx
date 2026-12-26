"use client";
import { useRef, useState } from "react";
import { useAct } from "./act";
type L = { key: string; label: string; start: number; now: number; offer: boolean };
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** All prices in one list. What a buyer will pay is worked out beside each box, and the changes are read back before they count. */
export function PriceForm({ list, pct, locked }: { list: L[]; pct: number; locked: boolean }) {
  const [v, setV] = useState<Record<string, string>>(Object.fromEntries(list.map((x) => [x.key, String(x.now)]))), { run, busy } = useAct(), box = useRef<HTMLDialogElement>(null), [error, setError] = useState("");
  const num = (x: L) => (v[x.key] === "" ? x.start : Number(v[x.key])), changed = list.filter((x) => num(x) !== x.now), pays = (x: L) => (pct && x.offer ? Math.max(1, Math.floor((num(x) * (100 - pct)) / 100)) : num(x));
  return (
    <form onSubmit={(e) => { e.preventDefault(); setError(""); box.current?.showModal(); }}>
      <table className="tbl stackable pricey"><thead><tr><th>What</th><th>Price</th><th className="r">Buyers pay now</th></tr></thead><tbody>
        {list.map((x) => <tr key={x.key}><td><b>{x.label}</b>{x.now !== x.start && <small>First price {inr(x.start)}</small>}</td><td data-l="Price"><input aria-label={`${x.label}, rupees`} type="number" inputMode="numeric" min={1} max={99999} disabled={locked} value={v[x.key]} placeholder={String(x.start)} onChange={(e) => setV({ ...v, [x.key]: e.target.value })} style={{ width: 120 }} /></td><td className="r" data-l="Buyers pay now"><b>{Number.isFinite(pays(x)) ? inr(pays(x)) : ""}</b>{pct > 0 && x.offer && <small>{pct}% off</small>}</td></tr>)}
      </tbody></table>
      {!locked && <div className="acts" style={{ marginTop: 18 }}><button className="btn main" disabled={!changed.length}>{changed.length ? `Check ${changed.length} change${changed.length > 1 ? "s" : ""}` : "No changes yet"}</button>{changed.length > 0 && <button type="button" className="btn" onClick={() => setV(Object.fromEntries(list.map((x) => [x.key, String(x.now)])))}>Undo</button>}</div>}
      <dialog ref={box} aria-label="Change prices"><div className="win"><h2>Change {changed.length === 1 ? "this price" : "these prices"}?</h2><ul className="points">{changed.map((x) => <li key={x.key}>{x.label}: {inr(x.now)} to <b>{inr(num(x))}</b></li>)}</ul>{error && <p className="err" role="alert">{error}</p>}<div className="acts"><button type="button" className="btn" onClick={() => box.current?.close()}>Go back</button><button type="button" className="btn main" disabled={busy} aria-busy={busy} onClick={async () => { const r = await run("prices.save", Object.fromEntries(list.map((x) => [x.key, v[x.key] === "" ? null : Number(v[x.key])])), true); if (r.error) setError(r.error); else box.current?.close(); }}>Change prices</button></div></div></dialog>
    </form>
  );
}
