"use client";
import { useState } from "react";
import { reviewLink } from "@/lib/rules";
import { dayName } from "@/lib/say";
import { TRADE } from "@/lib/trades";
import type { Batch, Offer, Praise } from "@/lib/types";
import { fresh, Item, none, One, ORDER, swap, T3, type P } from "./fields";

/** The parts that clinics don't have: the week of a class, offers, customers' words and the places a home service goes to. */
export function BatchList({ site: s, lang, edit }: P) {
  const set = (i: number, x: Partial<Batch>) => edit((n) => ({ ...n, batches: n.batches.map((y, j) => (j === i ? { ...y, ...x } : y)) })), gym = s.trade === "gym", word = gym ? "class" : "batch";
  return (<>
    {s.batches.map((b, i) => <Item key={b.id} title={`${b.name[lang] || b.name.en || `New ${word}`}${b.full ? " (full)" : ""}`} up={i ? () => edit((n) => ({ ...n, batches: swap(n.batches, i) })) : undefined} remove={() => edit((n) => ({ ...n, batches: n.batches.filter((y) => y.id !== b.id) }))}>
      <T3 label={`Name of the ${word}`} value={b.name} lang={lang} max={60} on={(name) => set(i, { name })} hint={gym ? "For example Morning yoga" : "For example Class 10 maths"} />
      <T3 label="Who it is for (optional)" value={b.who} lang={lang} max={70} on={(who) => set(i, { who })} />
      <fieldset className="ticks days"><legend>Days</legend>{ORDER.map((d) => <label key={d}><input type="checkbox" checked={b.days.includes(d)} onChange={() => set(i, { days: b.days.includes(d) ? b.days.filter((x) => x !== d) : [...b.days, d] })} /><span>{dayName(d, "en", true)}</span></label>)}</fieldset>
      <div className="duo"><label className="f">Starts<input type="time" value={b.from} onChange={(e) => set(i, { from: e.target.value })} /></label><label className="f">Ends<input type="time" value={b.to} onChange={(e) => set(i, { to: e.target.value })} />{b.from && b.to && b.from >= b.to && <small className="bad">It must end later than it starts.</small>}</label></div>
      <div className="duo"><One label="Fee in rupees (optional)" value={b.fee === null ? "" : String(b.fee)} max={7} on={(v) => { const d = v.replace(/\D/g, ""); set(i, { fee: d ? Number(d) : null }); }} /><label className="f">For<select value={b.per} onChange={(e) => set(i, { per: e.target.value as Batch["per"] })}><option value="month">a month</option><option value="course">the whole course</option><option value="class">one class</option><option value="year">a year</option></select></label></div>
      <label className="tick"><input type="checkbox" checked={Boolean(b.full)} onChange={(e) => set(i, { full: e.target.checked })} /><span>This {word} is full. It stays on the page, and nobody can ask for it.</span></label>
    </Item>)}
    {s.batches.length < 40 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, batches: [...n.batches, { id: fresh("b"), name: none(), who: none(), days: [], from: "17:00", to: "18:00", fee: null, per: "month" }] }))}>Add a {word}</button>}
    <p className="small">Days, times, fees and “full” go live at once, without a new approval.</p></>);
}
export function OfferList({ site: s, lang, edit }: P) {
  const set = (i: number, x: Partial<Offer>) => edit((n) => ({ ...n, offers: n.offers.map((y, j) => (j === i ? { ...y, ...x } : y)) }));
  return (<>
    <p className="small">Say exactly what people get, and put a last day on it. After that day the offer leaves your page by itself.</p>
    {s.offers.map((o, i) => <Item key={o.id} title={o.text[lang] || o.text.en || "New offer"} remove={() => edit((n) => ({ ...n, offers: n.offers.filter((y) => y.id !== o.id) }))}>
      <T3 label="The offer" value={o.text} lang={lang} max={120} on={(text) => set(i, { text })} hint="For example: Hair spa and haircut together for ₹1,300" /><label className="f">Last day<input type="date" value={o.till} onChange={(e) => set(i, { till: e.target.value })} />{!o.till && <small className="bad">It needs a last day before it can show.</small>}</label>
    </Item>)}
    {s.offers.length < 4 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, offers: [...n.offers, { id: fresh("o"), text: none(), till: "" }] }))}>Add an offer</button>}</>);
}
export function PraiseList({ site: s, edit }: P) {
  const set = (i: number, x: Partial<Praise>) => edit((n) => ({ ...n, praise: n.praise.map((y, j) => (j === i ? { ...y, ...x } : y)) })), T = TRADE[s.trade];
  return (<>
    <p className="small">Only words that a real {T.person} said or wrote to you, as they said them. AI can’t add these. Don’t copy them from Google, because Google doesn’t allow it. {s.reviews && reviewLink(s.reviews) ? "Your link to Google stays on the page." : "You can link to your Google reviews under Phone, address and links."}</p>
    {s.praise.map((x, i) => <Item key={x.id} title={x.by || "New"} remove={() => edit((n) => ({ ...n, praise: n.praise.filter((y) => y.id !== x.id) }))}>
      <label className="f">Their words<textarea rows={3} maxLength={300} value={x.text} onChange={(e) => set(i, { text: e.target.value, ok: false })} /></label>
      <div className="duo"><One label="Their name" value={x.by} max={40} on={(by) => set(i, { by, ok: false })} hint="First name is enough" /><One label="When (optional)" value={x.when} max={30} on={(when) => set(i, { when })} hint="For example November 2026" /></div>
      <label className="tick"><input type="checkbox" checked={x.ok} disabled={!x.by.trim() || x.text.trim().length < 8} onChange={(e) => set(i, { ok: e.target.checked })} /><span>A real {T.person} said this, and agreed that I may show it with their name.</span></label>
    </Item>)}
    {s.praise.length < 8 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, praise: [...n.praise, { id: fresh("w"), by: "", text: "", when: "", ok: false }] }))}>Add a {T.person}’s words</button>}</>);
}
export function AreaList({ site: s, lang, edit }: P) {
  const [text, setText] = useState("");
  const add = () => { const names = text.split(/[,\n]/).map((x) => x.trim()).filter((x) => x.length > 1).slice(0, 24 - s.areas.length); if (names.length) edit((n) => ({ ...n, areas: [...n.areas, ...names.map((x) => ({ id: fresh("a"), name: { ...none(), [lang]: x.slice(0, 40) } }))] })); setText(""); };
  return (<>
    <p className="small">The areas you go to. People tap theirs and ask for a visit.</p>
    <ul className="arealist">{s.areas.map((a) => <li key={a.id}><input aria-label="Area" lang={lang} value={a.name[lang]} placeholder={a.name.en || a.name.mr} maxLength={40} onChange={(e) => edit((n) => ({ ...n, areas: n.areas.map((y) => (y.id === a.id ? { ...y, name: { ...y.name, [lang]: e.target.value } } : y)) }))} /><button type="button" className="x" aria-label={`Remove ${a.name.en || "this area"}`} onClick={() => edit((n) => ({ ...n, areas: n.areas.filter((y) => y.id !== a.id) }))}>×</button></li>)}</ul>
    {s.areas.length < 24 && <form className="join small" onSubmit={(e) => { e.preventDefault(); add(); }}><input aria-label="Areas to add" value={text} placeholder="Nerul, Seawoods, Belapur" onChange={(e) => setText(e.target.value)} /><button className="btn two">Add</button></form>}</>);
}
