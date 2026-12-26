"use client";
import { useId, useState } from "react";
import { send } from "@/components/api";
import { reviewLink, showPhone, slots } from "@/lib/rules";
import { dayName, slotText } from "@/lib/say";
import type { Found } from "@/lib/maps";
import type { Site } from "@/lib/types";
import type { Edit } from "./fields";

type Key = "phone" | "address" | "hours" | "map" | "reviews";
const NAME: Record<Key, string> = { phone: "Phone number", address: "Address", hours: "Timings", map: "Link to your place on the map", reviews: "Link to your Google reviews" };
/** The clinic pastes its Maps link, sees what Google shows, and ticks what is right. Only what it ticks goes on its site. */
export function MapsBox({ id, edit, site, seen, onWebsite }: { id: string; edit: Edit; site: Site; seen?: () => void; onWebsite?: (url: string) => void }) {
  const [link, setLink] = useState(site.map), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [found, setFound] = useState<Found | null>(null), [on, setOn] = useState<Key[]>([]), [val, setVal] = useState({ phone: "", address: "" }), [added, setAdded] = useState("");
  const box = useId();
  async function look() {
    if (!link.trim()) return setErr("Paste the link first.");
    setBusy(true); setErr(""); setAdded(""); setFound(null);
    const r = await send<{ found: Found }>(`/api/clinic/${id}`, { act: "maps", link });
    setBusy(false);
    if (!r.found) return setErr(r.error || "");
    setFound(r.found); setOn([]); setVal({ phone: showPhone(r.found.phone), address: r.found.address });
    if (r.found.website) onWebsite?.(r.found.website);
  }
  const has = (f: Found): Key[] => (["phone", "address", "hours", "map", "reviews"] as Key[]).filter((k) => (k === "hours" ? f.hours : k === "reviews" ? reviewLink(f.reviews) || f.practice : f[k]));
  function add() {
    if (!found || !on.length) return;
    const d = val.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    edit((s) => ({ ...s, ...(on.includes("phone") && d.length === 10 ? { phone: `+91${d}` } : {}), ...(on.includes("address") ? { address: { en: val.address.trim(), mr: s.address.en === val.address.trim() ? s.address.mr : "", hi: s.address.en === val.address.trim() ? s.address.hi : "" } } : {}), ...(on.includes("hours") && found.hours ? { hours: found.hours.map((h) => slots(h)) } : {}), ...(on.includes("map") ? { map: found.map || link.trim() } : {}), ...(on.includes("reviews") ? { reviews: found.reviews } : {}) }));
    setAdded(`${on.length} ${on.length === 1 ? "detail" : "details"} added to your site.${on.includes("address") ? " Press “Fill them with AI” to get the address in Marathi and Hindi." : ""}`); setFound(null); seen?.();
  }
  return (<section className="mapsbox">
    <label htmlFor={box}>Your clinic’s Google Maps link</label>
    <div className="join small"><input id={box} type="url" inputMode="url" value={link} maxLength={1500} placeholder="https://maps.app.goo.gl/…" onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void look(); } }} /><button type="button" className="btn" disabled={busy} onClick={look}>{busy ? "Looking" : "Look it up"}</button></div>
    <small>In Google Maps, tap your clinic’s name, then Share, then Copy link.</small>
    <p className="err" role="alert">{err}</p>{added && <p className="reply" role="status">{added}</p>}
    {found && <div className="found" role="group" aria-label="What Google Maps shows">
      <h3>Is this you?</h3><p><b>{found.name}</b>{found.kind && `, ${found.kind.toLowerCase()}`}</p>{found.practice && <p className="testnote">A made-up answer. The real look-up needs a key from Google.</p>}{found.closed && <p className="bad">Google Maps says this place is closed. If that is wrong, correct it there too.</p>}
      <p className="small">Tick each line that is right. Correct a line before you tick it. Only what you tick goes on your site, as your own details.</p>
      <ul>{has(found).map((k) => <li key={k}><label><input type="checkbox" checked={on.includes(k)} onChange={() => setOn((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]))} /><b>{NAME[k]}</b></label>
        {k === "phone" || k === "address" ? <input aria-label={NAME[k]} value={val[k]} maxLength={k === "phone" ? 16 : 220} onChange={(e) => setVal({ ...val, [k]: e.target.value })} /> : k === "hours" ? <dl>{[1, 2, 3, 4, 5, 6, 0].map((d) => <div key={d}><dt>{dayName(d, "en", true)}</dt><dd>{found.hours![d].length ? found.hours![d].map((x) => slotText(x, "en")).join(", ") : "Closed"}</dd></div>)}</dl> : null}</li>)}</ul>
      <p className="gmaps" translate="no">Google Maps</p>
      <div className="row"><button type="button" className="btn" disabled={!on.length} onClick={add}>{on.length ? `Add the ${on.length} I ticked` : "Tick what is right"}</button><button type="button" className="link" onClick={() => setFound(null)}>This isn’t my clinic</button></div>
      <p className="small">Google’s photos and reviews can’t be copied. Add your own photos under Photos and logo.</p></div>}
  </section>);
}
