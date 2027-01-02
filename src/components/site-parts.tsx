"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { Batch, Lang, Rate, Site, Tri } from "@/lib/types";
import { sum } from "@/lib/about";
import { choices, clockText, dateText, dayName, lasts, meets, say, type Word } from "@/lib/say";
import { india, minutes } from "@/lib/rules";
import { TRADE } from "@/lib/trades";
import { vars } from "@/lib/worlds";
import { Scene } from "./scenes";
import { Motif } from "./motif";

// The parts of a page that a clinic doesn't have, and the form that every kind shares.
export type Bag = Record<string, number>;
type P = { s: Site; l: Lang };
const words = (s: Site, l: Lang) => (k: Word) => say(k, l, s.trade);
const tr = (l: Lang) => (x?: Tri) => (x ? x[l] || x.en || x.mr || x.hi : "");
const rs = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const isEvening = (min: number) => min >= 1080 || min < 420;

/** An offer leaves the page by itself after its last day. */
export const running = (s: Site, now: number) => { const t = india(now).iso; return s.offers.filter((o) => o.till && o.till >= t); };
export function Offers({ s, l, now }: P & { now: number }) {
  const w = words(s, l), t = tr(l);
  return (<section className="sec offers" id="offers"><div className="in"><h2>{w("offers")}</h2><ul>{running(s, now).map((o) => { const d = dateText(o.till, l, { day: "numeric", month: "long" }); return <li key={o.id}><p>{t(o.text)}</p><span>{l === "en" ? <>{w("till")} <b>{d}</b></> : <><b>{d}</b> {w("till")}</>}</span></li>; })}</ul></div></section>);
}

const Mark = ({ m, w }: { m?: Rate["mark"]; w: (k: Word) => string }) => (m ? <span className={`fmark ${m === "veg" ? "v" : "n"}`}><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.4" />{m === "veg" ? <circle cx="10" cy="10" r="4.6" fill="currentColor" /> : <path d="M10 5l5.4 9.6H4.6z" fill="currentColor" />}</svg><em className="sr">{w(m)}</em></span> : null);
const Price = ({ r, w, l }: { r: Rate; w: (k: Word) => string; l: Lang }) => <strong>{r.price === null ? w("onAsk") : <>{r.price > 0 && r.from && l === "en" && <small>{w("from")} </small>}{r.price === 0 ? w("free") : rs(r.price)}{r.price > 0 && r.from && l !== "en" && <small> {w("from")}</small>}</>}</strong>;

/** A menu to tick from (salon, home service) or a counter with a basket (cafe, shop). */
export function Menu({ s, l, bag, set, draft, base, pic }: P & { bag: Bag; set: (b: Bag) => void; draft?: boolean; base: string; pic: (f: string) => string }) {
  const w = words(s, l), t = tr(l), counter = TRADE[s.trade].shows === "counter", cards = s.trade === "shop", canOrder = counter ? Boolean(s.whatsapp) : s.ask;
  const groups = useMemo(() => { const g: { key: string; name?: Tri; items: Rate[] }[] = []; for (const r of s.rates) { const k = r.group?.en || r.group?.mr || r.group?.hi || ""; const at = g.find((x) => x.key === k); if (at) at.items.push(r); else g.push({ key: k, name: r.group, items: [r] }); } return g; }, [s.rates]);
  const [veg, setVeg] = useState(false), [at, setAt] = useState(""), mixed = s.trade === "food" && s.rates.some((r) => r.mark === "veg") && s.rates.some((r) => r.mark && r.mark !== "veg");
  const shown = groups.filter((g) => !at || g.key === at).map((g) => ({ ...g, items: g.items.filter((r) => !veg || r.mark === "veg") })).filter((g) => g.items.length);
  const put = (id: string, n: number) => { const b = { ...bag }; if (n > 0) b[id] = Math.min(n, counter ? 20 : 1); else delete b[id]; set(b); };
  const step = (r: Rate) => { const n = bag[r.id] || 0, name = t(r.name); return n ? <span className="stepper"><button type="button" aria-label={`${w("less1")}: ${name}`} onClick={() => put(r.id, n - 1)}>−</button><b aria-live="polite">{n}</b><button type="button" aria-label={`${w("more1")}: ${name}`} onClick={() => put(r.id, n + 1)}>+</button></span> : <button type="button" className="addone" aria-label={`${w("add")}: ${name}`} onClick={() => put(r.id, 1)}>{w("add")}</button>; };
  const price = (r: Rate) => <Price r={r} w={w} l={l} />;
  return (
    <section className={`sec menu t-${s.trade}`} id="rates"><div className="in">
      <div className="mhead"><div><h2>{w("rates")}</h2>{canOrder && !counter && <p>{w("pickHint")}</p>}</div>
        {(groups.length > 1 || mixed) && <div className="mbar">{groups.filter((g) => g.key).length > 1 && <div className="gtabs" role="group" aria-label={w("rates")}><button type="button" aria-pressed={!at} onClick={() => setAt("")}>{w("everything")}</button>{groups.filter((g) => g.key).map((g) => <button key={g.key} type="button" aria-pressed={at === g.key} onClick={() => setAt(at === g.key ? "" : g.key)}>{t(g.name)}</button>)}</div>}{mixed && <label className="vegonly"><input type="checkbox" checked={veg} onChange={(e) => setVeg(e.target.checked)} /><i /><span>{w("onlyVeg")}</span></label>}</div>}</div>
      <div className={canOrder ? "mwrap" : ""}>
        <div className="mlist">{shown.map((g) => <div key={g.key} className="mgroup">{g.name && <h3>{t(g.name)}</h3>}
          <ul className={cards ? "cards" : "rows"}>{g.items.map((r, i) => { const n = bag[r.id] || 0; return cards
            ? <li key={r.id} className={r.out ? "gone" : n ? "in1" : ""}><div className="pic">{r.photo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={pic(r.photo)} alt="" loading="lazy" /> : <div className={`swatch s${i % 4}`}><Motif world={s.world} a="currentColor" b="currentColor" /><Motif world={s.world} a="currentColor" b="currentColor" /><Motif world={s.world} a="currentColor" b="currentColor" /></div>}{r.out && <em>{w("out")}</em>}</div><h4>{t(r.name)}</h4>{t(r.line) && <p>{t(r.line)}</p>}<div className="buy">{price(r)}{canOrder && !r.out && step(r)}</div></li>
            : !counter && canOrder
              ? <li key={r.id} className={r.out ? "gone" : n ? "in1" : ""}><label><input type="checkbox" checked={n > 0} disabled={r.out} onChange={() => put(r.id, n ? 0 : 1)} /><i aria-hidden="true" /><span className="what"><b>{t(r.name)}</b>{t(r.line) && <small>{t(r.line)}</small>}</span>{r.mins ? <span className="mins">{lasts(r.mins, l)}</span> : null}{r.out ? <strong>{w("out")}</strong> : price(r)}</label></li>
              : <li key={r.id} className={r.out ? "gone" : n ? "in1" : ""}>{r.photo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={pic(r.photo)} alt="" loading="lazy" />}<span className="what"><b><Mark m={r.mark} w={w} />{t(r.name)}</b>{r.mark === "egg" && <small aria-hidden="true" className="egg">{w("egg")}</small>}{t(r.line) && <small>{t(r.line)}</small>}</span>{r.out ? <strong className="off">{w("out")}</strong> : <>{price(r)}{canOrder && step(r)}</>}</li>; })}</ul></div>)}
          <p className="foot">{s.ratesOn && <span>{w("asOn")} {dateText(s.ratesOn, l)}</span>}{!draft && <a href={`${base}/rates`}>{w("print")}</a>}</p></div>
        {canOrder && <Slip s={s} l={l} bag={bag} set={set} />}
      </div>
    </div></section>);
}

/** The order as text, ready to send. Nothing of it reaches Proveo. */
export function orderLink(s: Site, l: Lang, bag: Bag) {
  const x = sum(s, bag), t = tr(l), w = words(s, l);
  return `https://wa.me/${s.whatsapp.replace("+", "")}?text=${encodeURIComponent([w("orderHello"), ...x.items.map((r) => `${bag[r.id]} × ${t(r.name)}`), ...(x.inr ? ["", `${w("total")}: ${x.from ? `${w("about")} ` : ""}${rs(x.inr)}`] : [])].join("\n"))}`;
}
/** What has been picked: a salon's slip, a kitchen's order ticket, a shop's bag. */
function Slip({ s, l, bag, set }: P & { bag: Bag; set: (b: Bag) => void }) {
  const w = words(s, l), t = tr(l), x = sum(s, bag), counter = TRADE[s.trade].shows === "counter";
  return (<aside className={`slipbox ${x.n ? "on" : ""}`} aria-live="polite"><div className="torn"><b className="slip">{w("basket")}</b>
    {x.n ? <><ul>{x.items.map((r) => <li key={r.id}><span>{counter && <i>{bag[r.id]} ×</i>} {t(r.name)}</span><b>{r.price === null ? w("onAsk") : rs(r.price * bag[r.id])}</b></li>)}</ul>
      <p className="tot"><span>{w("total")}{x.mins ? <small>{lasts(x.mins, l)}</small> : null}</span><b>{x.from && l === "en" ? <small>{w("fromTotal")} </small> : null}{rs(x.inr)}{x.from && l !== "en" ? <small> {w("fromTotal")}</small> : null}</b></p>
      {counter ? <a className="btn" href={orderLink(s, l, bag)} target="_blank" rel="noopener noreferrer">{w("sendOrder")}</a> : <a className="btn" href="#ask">{w("ask")}</a>}
      {counter && <p className="fine">{w("orderNote")}</p>}<button type="button" className="clear" onClick={() => set({})}>{w("clear")}</button></>
      : <p className="empty">{counter ? (l === "en" ? "Nothing here yet. Add what you like." : l === "mr" ? "अजून काही नाही. आवडेल ते जोडा." : "अभी कुछ नहीं। जो पसंद हो, जोड़ें।") : w("pickHint")}</p>}</div></aside>);
}
/** On a phone the same thing sits at the foot of the screen while something is picked. */
export function SlipBar({ s, l, bag }: P & { bag: Bag }) {
  const w = words(s, l), x = sum(s, bag), counter = TRADE[s.trade].shows === "counter";
  if (!x.n) return null;
  return <div className="slipbar"><p><b>{x.from && l === "en" ? `${w("fromTotal")} ` : ""}{rs(x.inr)}</b><span>{l === "en" ? `${x.n} picked` : l === "mr" ? `${x.n} निवडले` : `${x.n} चुने`}{x.mins ? `, ${lasts(x.mins, l)}` : ""}</span></p>{counter ? <a href={orderLink(s, l, bag)} target="_blank" rel="noopener noreferrer">{w("sendOrder")}</a> : <a href="#ask">{w("ask")}</a>}</div>;
}

/** The batch to show first: the next one that still has room, starting with today. */
export function nextBatch(s: Site, now: number) {
  const d = india(now).day, free = s.batches.filter((b) => !b.full && b.days.length);
  for (let i = 0; i < 7; i++) { const on = free.filter((b) => b.days.includes((d + i) % 7)).sort((a, b) => a.from.localeCompare(b.from)); if (on[0]) return on[0].id; }
  return s.batches[0]?.id ?? "";
}
const PER: Record<Batch["per"], Word> = { month: "perMonth", course: "perCourse", class: "perClass", year: "perYear" };
/** The week of a class or a studio, day by day. Tapping a batch lights it up on every day it meets. */
export function Batches({ s, l, now, picked, pick, children }: P & { now: number; picked: string; pick: (id: string) => void; children?: React.ReactNode }) {
  const w = words(s, l), t = tr(l), today = india(now), used = [1, 2, 3, 4, 5, 6, 0].filter((d) => s.batches.some((b) => b.days.includes(d)));
  const [day, setDay] = useState(-1), b = s.batches.find((x) => x.id === picked) ?? s.batches[0], show = day >= 0 ? day : b?.days.includes(today.day) ? today.day : [1, 2, 3, 4, 5, 6].map((i) => (today.day + i) % 7).find((d) => b?.days.includes(d)) ?? used[0];
  const sun = (m: string) => { const v = Math.min(1, Math.max(0, (minutes(m || "09:00") - 300) / 960)); return { "--sun": v.toFixed(2) } as React.CSSProperties; };
  if (!b) return null;
  const open = (x: Batch) => x.days.includes(today.day) && today.min >= minutes(x.from) && today.min < minutes(x.to);
  return (
    <section className={`sec week7 t-${s.trade}`} id="batches"><div className="in"><h2>{w("batches")}</h2>
      <div className="dtabs" role="group" aria-label={w("day")}>{used.map((d) => <button key={d} type="button" aria-pressed={d === show} onClick={() => { setDay(d); const on = s.batches.filter((x) => x.days.includes(d)).sort((x, y) => x.from.localeCompare(y.from)); if (!on.some((x) => x.id === b.id)) pick((on.find((x) => !x.full) ?? on[0]).id); }}>{dayName(d, l, true)}</button>)}</div>
      <div className="grid7" style={{ "--cols": used.length } as React.CSSProperties}>{used.map((d) => <div key={d} className={`col ${d === show ? "show" : ""} ${d === today.day ? "today" : ""}`}><h3>{dayName(d, l)}{d === today.day && <i>{w("today")}</i>}</h3>
        <ul>{s.batches.filter((x) => x.days.includes(d)).sort((x, y) => x.from.localeCompare(y.from)).map((x) => <li key={x.id}><button type="button" style={sun(x.from)} className={`${x.id === b.id ? "lit" : ""} ${x.full ? "full" : ""}`} aria-pressed={x.id === b.id} onClick={() => pick(x.id)}><span>{clockText(x.from, l)}</span><b>{t(x.name)}</b>{x.full ? <em>{w("fullNow")}</em> : open(x) && d === today.day ? <em className="live">{w("today")}</em> : null}</button></li>)}</ul></div>)}</div>
      <div className="bwrap"><div className="bcard" key={b.id} aria-live="polite"><h3>{t(b.name)}</h3>{t(b.who) && <p>{t(b.who)}</p>}
        <dl><div><dt>{w("day")}</dt><dd>{b.days.length === 7 ? w("allWeek") : [...b.days].sort((x, y) => (x || 7) - (y || 7)).map((d) => dayName(d, l, true)).join(", ")}</dd></div><div><dt>{w("time")}</dt><dd>{clockText(b.from || "00:00", l)} {{ en: "to", mr: "ते", hi: "से" }[l]} {clockText(b.to || "00:00", l)}</dd></div>
          <div className="fee"><dt className="sr">{l === "en" ? "Fee" : l === "mr" ? "फी" : "फ़ीस"}</dt><dd>{b.fee === null ? w("onAsk") : <><b>{rs(b.fee)}</b> {w(PER[b.per])}</>}</dd></div></dl>
        {b.full && <p className="fullnote">{w("fullNow")}</p>}</div>{children}</div>
    </div></section>);
}

/** The places a home service goes to, drawn as stops on a line. */
export function Areas({ s, l, at, set }: P & { at: string; set: (id: string) => void }) {
  const w = words(s, l), t = tr(l);
  return (<section className="sec areas" id="areas"><div className="in"><h2>{w("areas")}</h2><ol>{s.areas.map((x) => <li key={x.id} className={x.id === at ? "on" : ""}><button type="button" aria-pressed={x.id === at} onClick={() => { set(x.id === at ? "" : x.id); if (x.id !== at && s.ask) document.getElementById("ask")?.scrollIntoView({ block: "center" }); }}><i /><span>{t(x.name)}</span></button></li>)}</ol><p>{w("elsewhere")}</p></div></section>);
}

export function PraiseWall({ s, l }: P) {
  const w = words(s, l);
  return (<section className="sec tinted praise" id="praise"><div className="in"><h2>{w("praise")}</h2><ul className={`n${Math.min(3, s.praise.length)}`}>{s.praise.map((x) => <li key={x.id}><blockquote>{x.text}</blockquote><p><b>{x.by}</b>{x.when && <span>{x.when}</span>}</p></li>)}</ul><p className="fine">{w("praiseNote")}{s.reviews && <> <a href={s.reviews} target="_blank" rel="noopener noreferrer">{w("reviews")}</a></>}</p></div></section>);
}

// ---------- asking for a time ----------

type AskP = P & { slug: string; now: number; draft?: boolean; byWa: boolean; bag: Bag; area: string; setArea: (id: string) => void; batch: string; setBatch: (id: string) => void; /** A drawn page brings its own picture of the chosen hour. */ ticket?: (iso: string, time: string) => React.ReactNode; step?: number };
/** The one form of every site. A batch, a number of people, a place or the ticked services come from the site's own lists, never from a box to type in. */
export function Ask({ s, slug, l, now, draft, byWa, bag, area, setArea, batch, setBatch, ticket, step = 0 }: AskP) {
  const hourNow = Math.floor(now / 600_000), asks = TRADE[s.trade].asks, free = s.batches.filter((b) => !b.full), byBatch = asks === "batch" && s.batches.length > 0, bt = byBatch ? free.find((b) => b.id === batch) ?? free[0] : undefined;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const days = useMemo(() => (byBatch ? (bt ? meets(bt, now, 6) : []) : choices(s.hours, now)), [s.hours, hourNow, bt]);
  const [iso, setIso] = useState(""), [time, setTime] = useState(""), [people, setPeople] = useState(2), [state, setState] = useState<"" | "busy" | "sent" | "failed" | "fix" | "how" | "draft">(""), [how, setHow] = useState<"" | "wa" | "call">("");
  const w = words(s, l), t = tr(l), d = days.find((x) => x.iso === iso) || days[0], tm = d?.times.includes(time) ? time : d?.times[0], x = sum(s, bag, step);
  const show = () => (ticket ? ticket(d.iso, tm!) : <Ticket s={s} l={l} iso={d.iso} time={tm!} />);
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state === "sent") done.current?.focus(); }, [state]);
  if (!d) return null;
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), name = String(f.get("name") || "").trim(), phone = String(f.get("phone") || "").replace(/\D/g, "");
    if (name.length < 2 || phone.replace(/^(91|0)(?=\d{10}$)/, "").length !== 10) return setState("fix");
    if (byWa && !how) return setState("how");
    if (draft) return setState("draft");
    setState("busy");
    const r = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, name, phone, day: d!.iso, time: tm, wa: byWa && how === "wa", lang: l, website: f.get("website"), ...(bt ? { batch: bt.id } : {}), ...(asks === "table" ? { people } : {}), ...(area ? { area } : {}), ...(TRADE[s.trade].shows === "menu" ? { picks: Object.keys(bag) } : {}) }) }).catch(() => null);
    setState(r?.ok ? "sent" : "failed");
  }
  if (state === "sent") return (<div className="ask" id="ask" ref={done} tabIndex={-1} role="status"><h3>{w("sentTitle")}</h3>{show()}<p>{w(how === "wa" && byWa ? "sentWa" : "sentText")}</p><button type="button" className="btn two" onClick={() => setState("")}>{w("another")}</button></div>);
  return (
    <form className="ask" id="ask" onSubmit={send} noValidate>
      <h3>{w("ask")}</h3><p>{w(byWa ? "askLead2" : "askLead")}</p>{show()}
      {byBatch && free.length > 1 && <fieldset><legend>{w("batch")}</legend><div className="chips long">{free.map((b) => <label key={b.id}><input type="radio" name="batch" checked={b.id === bt!.id} onChange={() => { setBatch(b.id); setIso(""); }} /><span>{t(b.name)}</span></label>)}</div></fieldset>}
      {TRADE[s.trade].shows === "menu" && x.n > 0 && <p className="picked"><b>{w("forWhat")}</b>{x.items.map((r) => t(r.name)).join(", ")}<span>{[x.mins && lasts(x.mins, l), `${x.from && l === "en" ? `${w("fromTotal")} ` : ""}${rs(x.inr)}`].filter(Boolean).join(", ")}</span></p>}
      {asks === "table" && <fieldset><legend>{w("people")}</legend><div className="chips six">{[1, 2, 3, 4, 5, 6, 8, 10, 12, 15].map((n) => <label key={n}><input type="radio" name="people" checked={people === n} onChange={() => setPeople(n)} /><span>{n}</span></label>)}</div></fieldset>}
      {s.areas.length > 0 && <fieldset><legend>{w("area")}</legend><div className="chips slim">{s.areas.map((a) => <label key={a.id}><input type="radio" name="area" checked={area === a.id} onChange={() => setArea(a.id)} /><span>{t(a.name)}</span></label>)}</div></fieldset>}
      <fieldset><legend>{w("day")}</legend><div className="chips">{days.map((x) => <label key={x.iso}><input type="radio" name="day" checked={x.iso === d.iso} onChange={() => { setIso(x.iso); setTime(""); }} /><span><b>{dayName(x.day, l, true)}</b>{dateText(x.iso, l, { day: "numeric", month: "short" })}</span></label>)}</div></fieldset>
      {!byBatch && <fieldset><legend>{w("time")}</legend><div className="chips slim">{d.times.map((x) => <label key={x}><input type="radio" name="time" checked={x === tm} onChange={() => setTime(x)} /><span>{clockText(x, l)}</span></label>)}</div></fieldset>}
      <div className="two-up"><label>{w("yourName")}<input name="name" autoComplete="name" maxLength={60} /></label><label>{w("yourPhone")}<input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} /></label></div>
      {byWa && <fieldset><legend>{w("how")}</legend><div className="chips slim">{(["wa", "call"] as const).map((x) => <label key={x}><input type="radio" name="how" checked={how === x} onChange={() => { setHow(x); if (state === "how") setState(""); }} /><span>{w(x === "wa" ? "byWa" : "byCall")}</span></label>)}</div>{how === "wa" && <p className="fine wanote">{w("waNote")}</p>}</fieldset>}
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="btn" disabled={state === "busy"}>{state === "busy" ? w("sending") : w("send")}</button>
      <p className="msg" role="alert">{state === "fix" ? w("fix") : state === "how" ? w("pickHow") : state === "failed" ? w("failed") : state === "draft" ? w("draftAsk") : ""}</p>
      <p className="fine">{w("noHealth")}</p>
    </form>);
}

/** The chosen day and hour over the site's own drawing, which turns to evening for an evening visit. */
function Ticket({ s, l, iso, time }: P & { iso: string; time: string }) {
  const m = minutes(time), late = isEvening(m) ? 1 : 0, along = Math.min(1, Math.max(0, (m - 420) / 840));
  return (<div className="ticket" style={{ ...vars(s.world, late, s), "--sun": along.toFixed(3) } as React.CSSProperties}><Scene world={s.world} /><i aria-hidden="true" /><p aria-live="polite">{dateText(iso, l, { weekday: "long", day: "numeric", month: "long" })}<b>{clockText(time, l)}</b></p></div>);
}
