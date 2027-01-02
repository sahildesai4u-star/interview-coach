"use client";
import { useState } from "react";
import { RichMini } from "@/components/rich-mini";
import { LETTER } from "@/lib/looks";
import { apartFrom, castsOf, framesOf, IDEAS_FOR, LETTERS_FOR, richFor } from "@/lib/rich";
import { HEADS } from "@/lib/say-rich";
import { TRADE } from "@/lib/trades";
import { DRESSES, LETTERS, SHAPES, type HeadId, type Rich, type Site, type Tri, type Way } from "@/lib/types";
import { FAMILIES, FAMILY_IDS } from "@/rich/colours";
import { FACTS } from "@/rich/idea-facts";
import { LIGHTS, PLACES } from "@/rich/kit";
import { fresh, Item, none, partName, swap, T3, type P } from "./fields";

const PLACE: Record<Rich["place"], string> = { sea: "By the sea", hills: "Hills", lane: "Old lane", towers: "City towers", train: "Local train", market: "Street market", farm: "Fields", garden: "Garden" };
const LIGHT: Record<Rich["light"], string> = { dawn: "Early morning", day: "Day", dusk: "Evening", night: "Night" };
const FRAME: Record<Rich["frame"], string> = { right: "Drawing on the right", left: "Drawing on the left", middle: "Words on top" };
const SHAPE: Record<Rich["shape"], string> = { round: "Round", leaf: "One sharp corner", square: "Square", arch: "Arches" };
const DRESS: Record<Rich["dress"], string> = { fields: "Every section its own colour", paper: "Mostly white", bold: "Starts dark" };
const up1 = (s: string) => s[0].toUpperCase() + s.slice(1);
const Seg = <T extends string>({ legend, all, name, now, on }: { legend: string; all: readonly T[]; name: Record<T, string>; now: T; on: (v: T) => void }) => <fieldset className="plainset"><legend>{legend}</legend><div className="seg wrap">{all.map((x) => <button key={x} type="button" aria-pressed={x === now} onClick={() => on(x)}>{name[x]}</button>)}</div></fieldset>;

/** The look of a drawn page. Every choice comes from a list, so no choice can break the page. */
export function RichLook({ site: s, edit }: P) {
  const r = s.rich!, line = s.tagline.en || s.name.en, casts = castsOf(s.trade, r.idea), set = (x: Partial<Rich>) => edit({ rich: { ...r, ...x } }), [seen, setSeen] = useState<Rich[]>([r]);
  const another = () => { const next = apartFrom(richFor(s.trade, `${s.name.en}${seen.length}${r.seed}`, { seed: (r.seed + 131) % 900, idea: IDEAS_FOR[s.trade][seen.length % Math.min(4, IDEAS_FOR[s.trade].length)] }), seen, s.trade); setSeen((l) => [...l.slice(-8), next]); edit({ rich: next, letters: "" }); };
  return (<>
    <div className="f"><b>Your drawing</b><small>One idea runs through the whole page. Change it here, or ask in words above: “a bicycle in the hills, evening”.</small><div className="row"><button type="button" className="btn two" onClick={another}>Try another look</button>{seen.length > 1 && <button type="button" className="link" onClick={() => { edit({ rich: seen[seen.length - 2] }); setSeen((l) => l.slice(0, -1)); }}>Go back one</button>}</div></div>
    <fieldset className="looks"><legend>What is drawn</legend>{IDEAS_FOR[s.trade].map((i) => { const x: Rich = i === r.idea ? r : { ...r, idea: i, cast: castsOf(s.trade, i)[0], frame: framesOf(i).includes(r.frame) ? r.frame : "right" }; return <label key={i}><input type="radio" name="idea" checked={i === r.idea} onChange={() => edit({ rich: x })} /><RichMini rich={x} trade={s.trade} line={line} letters={s.letters} id={`look${i}`} /><span>{FACTS[i].name}</span></label>; })}</fieldset>
    {casts.length > 1 && <fieldset className="ideas4"><legend>For</legend>{casts.map((c) => <label key={c}><input type="radio" name="cast" checked={c === r.cast} onChange={() => set({ cast: c })} /><span>{up1(FACTS[r.idea].casts[c])}</span></label>)}</fieldset>}
    <Seg legend="Where" all={PLACES} name={PLACE} now={r.place} on={(place) => set({ place })} />
    <Seg legend="Light" all={LIGHTS} name={LIGHT} now={r.light} on={(light) => set({ light })} />
    <label className="tick"><input type="checkbox" checked={s.clock} onChange={(e) => edit({ clock: e.target.checked })} /><span>Show the night drawing after 6 in the evening</span></label>
    <fieldset className="fams"><legend>Colours</legend>{FAMILY_IDS.map((f) => { const c = FAMILIES[f]; return <label key={f}><input type="radio" name="family" aria-label={`${c.name}: ${c.mood}`} checked={f === r.family} onChange={() => set({ family: f })} /><span style={{ background: `linear-gradient(100deg,${c.sky[0]} 28%,${c.ground} 28% 50%,${c.a} 50% 70%,${c.b} 70% 86%,${c.gold} 86%)` }} /><b>{c.name}</b></label>; })}</fieldset>
    <Seg legend="Opening" all={framesOf(r.idea)} name={FRAME} now={r.frame} on={(frame) => set({ frame })} />
    <Seg legend="Corners" all={SHAPES} name={SHAPE} now={r.shape} on={(shape) => set({ shape })} />
    <Seg legend="Sections" all={DRESSES} name={DRESS} now={r.dress} on={(dress) => set({ dress })} />
    <fieldset className="letters"><legend>Lettering</legend>{LETTERS.map((x) => { const f = LETTER[(x || LETTERS_FOR[r.family]) as Exclude<typeof x, "">]; return <label key={x || "own"}><input type="radio" name="letters" aria-label={x ? f.name : "The one that goes with the colours"} checked={s.letters === x} onChange={() => edit({ letters: x })} /><span style={{ fontFamily: f.css, fontWeight: f.weight }}>{x ? f.name : "Its own"} दुकान</span></label>; })}</fieldset>
    <Seg legend="Movement" all={["lively", "calm", "still"] as const} name={{ lively: "Lively", calm: "Calm", still: "Still" }} now={s.motion} on={(motion) => edit({ motion })} />
    <p className="small">Changes to the look go live at once, without a new approval.</p></>);
}

/** Headings of the sections that this page has something in. */
export function HeadsEdit({ site: s, lang, edit }: P) {
  const parts = s.order.filter((x) => !["offers"].includes(x) && !s.hidden.includes(x)), set = (k: HeadId, v: Partial<{ h: Tri; p: Tri }>) => edit((n) => ({ ...n, heads: { ...n.heads, [k]: { h: n.heads[k]?.h ?? none(), p: n.heads[k]?.p ?? none(), ...v } } })), at = { en: 0, mr: 1, hi: 2 }[lang];
  return (<><p className="small">Leave one empty to use our plain heading.</p>{parts.map((k) => <Item key={k} title={s.heads[k]?.h[lang] || s.heads[k]?.h.en || partName(s.trade, k)} remove={() => edit((n) => { const { [k]: _k, ...heads } = n.heads; void _k; return { ...n, heads }; })}>
    <T3 label={`Heading of “${partName(s.trade, k)}”`} value={s.heads[k]?.h ?? none()} lang={lang} max={70} hint={HEADS[s.trade]?.[k]?.[at]} on={(h) => set(k, { h })} /><T3 label="A line under it (optional)" value={s.heads[k]?.p ?? none()} lang={lang} max={180} on={(p) => set(k, { p })} /></Item>)}</>);
}

/** The question that sorts visitors, the plan that counts back, and prices by size. */
export function ToolsEdit({ site: s, lang, edit }: P) {
  const T = TRADE[s.trade], things = [...s.batches.map((x) => ({ id: x.id, name: x.name })), ...s.services.map((x) => ({ id: x.id, name: x.title })), ...s.rates.slice(0, 60).map((x) => ({ id: x.id, name: x.name }))].filter((x) => x.name.en || x.name[lang]), way = (i: number, x: Partial<Way>) => edit((n) => ({ ...n, finder: { ...n.finder, ways: n.finder.ways.map((y, j) => (j === i ? { ...y, ...x } : y)) } }));
  const steps = s.sizes.steps, setSteps = (l: Tri[]) => edit((n) => ({ ...n, sizes: { ...n.sizes, steps: l }, rates: n.rates.map((r) => (r.at ? { ...r, at: l.map((_, i) => r.at![i] ?? null) } : r)) }));
  return (<>
    <h3>A question that helps people choose</h3>
    <T3 label="The question" value={s.finder.ask} lang={lang} max={70} hint="For example: How much time do you have?" on={(ask) => edit((n) => ({ ...n, finder: { ...n.finder, ask } }))} />
    {s.finder.ways.map((w, i) => <Item key={w.id} title={w.text[lang] || w.text.en || "New answer"} up={i ? () => edit((n) => ({ ...n, finder: { ...n.finder, ways: swap(n.finder.ways, i) } })) : undefined} remove={() => edit((n) => ({ ...n, finder: { ...n.finder, ways: n.finder.ways.filter((y) => y.id !== w.id) } }))}>
      <T3 label="What a visitor would say" value={w.text} lang={lang} max={50} on={(text) => way(i, { text })} /><T3 label="What you’d tell them (optional)" value={w.note} lang={lang} max={200} area on={(note) => way(i, { note })} />
      <fieldset className="picks"><legend>Show them</legend>{things.map((x) => <label key={x.id}><input type="checkbox" checked={w.picks.includes(x.id)} onChange={() => way(i, { picks: w.picks.includes(x.id) ? w.picks.filter((y) => y !== x.id) : [...w.picks, x.id].slice(0, 6) })} />{x.name[lang] || x.name.en}</label>)}</fieldset></Item>)}
    {s.finder.ways.length < 6 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, finder: { ...n.finder, ways: [...n.finder.ways, { id: fresh("f"), text: none(), note: none(), picks: [], room: "" }] } }))}>Add an answer</button>}
    <p className="small">It shows on your page once two answers are filled in.</p>
    {T.sections.includes("plan") && <><h3>A plan before a big day</h3>
      <T3 label="Heading" value={s.plan.title} lang={lang} max={80} on={(title) => edit((n) => ({ ...n, plan: { ...n.plan, title } }))} /><T3 label="Which date you ask for" value={s.plan.what} lang={lang} max={40} hint="For example: Date of the wedding" on={(what) => edit((n) => ({ ...n, plan: { ...n.plan, what } }))} />
      {s.plan.steps.map((x, i) => <Item key={x.id} title={`${x.before ? `${x.before} days before` : "On the day"}: ${x.text[lang] || x.text.en}`} remove={() => edit((n) => ({ ...n, plan: { ...n.plan, steps: n.plan.steps.filter((y) => y.id !== x.id) } }))}><div className="f"><label>Days before<input inputMode="numeric" value={x.before} maxLength={3} onChange={(e) => { const before = Math.min(400, Number(e.target.value.replace(/\D/g, "")) || 0); edit((n) => ({ ...n, plan: { ...n.plan, steps: n.plan.steps.map((y, j) => (j === i ? { ...y, before } : y)) } })); }} /></label></div><T3 label="What to do then" value={x.text} lang={lang} max={90} on={(text) => edit((n) => ({ ...n, plan: { ...n.plan, steps: n.plan.steps.map((y, j) => (j === i ? { ...y, text } : y)) } }))} /></Item>)}
      {s.plan.steps.length < 7 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, plan: { ...n.plan, steps: [...n.plan.steps, { id: fresh("n"), text: none(), before: 0 }] } }))}>Add a step</button>}</>}
    {s.trade !== "clinic" && <><h3>Prices that change with size</h3>
      <T3 label="What you’d ask" value={s.sizes.ask} lang={lang} max={60} hint="For example: How long is your hair?" on={(ask) => edit((n) => ({ ...n, sizes: { ...n.sizes, ask } }))} />
      {steps.map((x, i) => <div key={i} className="row"><T3 label={`Size ${i + 1}`} value={x} lang={lang} max={30} on={(v) => setSteps(steps.map((y, j) => (j === i ? v : y)))} /><button type="button" className="link danger" onClick={() => setSteps(steps.filter((_, j) => j !== i))}>Remove</button></div>)}
      {steps.length < 5 && <button type="button" className="btn two" onClick={() => setSteps([...steps, none()])}>Add a size</button>}
      {steps.length > 1 && s.rates.map((r) => <div key={r.id} className="f"><label className="tick"><input type="checkbox" checked={Boolean(r.at)} onChange={(e) => edit((n) => ({ ...n, rates: n.rates.map((y) => { if (y.id !== r.id) return y; const { at: _a, ...z } = y; void _a; return e.target.checked ? { ...z, at: steps.map(() => y.price) } : z; }) }))} /><span>{r.name[lang] || r.name.en}</span></label>
        {r.at && <div className="steps3">{steps.map((x, i) => <label key={i}>{x[lang] || x.en || `Size ${i + 1}`}<input inputMode="numeric" value={r.at![i] ?? ""} maxLength={7} onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); edit((n) => ({ ...n, rates: n.rates.map((y) => (y.id === r.id ? { ...y, at: y.at!.map((p, j) => (j === i ? (d ? Number(d) : null) : p)) } : y)) })); }} /></label>)}</div>}</div>)}</>}
  </>);
}
