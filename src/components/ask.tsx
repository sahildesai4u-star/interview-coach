"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { Lang, Site, Tri } from "@/lib/types";
import { sum } from "@/lib/about";
import { choices, clockText, dateText, dayName, lasts, meets, say, type Word } from "@/lib/say";
import { india } from "@/lib/time";
import { TRADE } from "@/lib/trades";

// The form that every kind of site shares, and what it goes by.
export type Bag = Record<string, number>;
type P = { s: Site; l: Lang };
const words = (s: Site, l: Lang) => (k: Word) => say(k, l, s.trade);
const tr = (l: Lang) => (x?: Tri) => (x ? x[l] || x.en || x.mr || x.hi : "");
const rs = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const isEvening = (min: number) => min >= 1080 || min < 420;

/** An offer leaves the page by itself after its last day. */
export const running = (s: Site, now: number) => { const t = india(now).iso; return s.offers.filter((o) => o.till && o.till >= t); };
/** The batch to show first: the next one that still has room, starting with today. */
export function nextBatch(s: Site, now: number) {
  const d = india(now).day, free = s.batches.filter((b) => !b.full && b.days.length);
  for (let i = 0; i < 7; i++) { const on = free.filter((b) => b.days.includes((d + i) % 7)).sort((a, b) => a.from.localeCompare(b.from)); if (on[0]) return on[0].id; }
  return s.batches[0]?.id ?? "";
}

// ---------- asking for a time ----------

type AskP = P & { slug: string; now: number; draft?: boolean; byWa: boolean; bag: Bag; area: string; setArea: (id: string) => void; batch: string; setBatch: (id: string) => void; /** The picture of the chosen hour. */ ticket: (iso: string, time: string) => React.ReactNode; step?: number };
/** The one form of every site. A batch, a number of people, a place or the ticked services come from the site's own lists, never from a box to type in. */
export function Ask({ s, slug, l, now, draft, byWa, bag, area, setArea, batch, setBatch, ticket, step = 0 }: AskP) {
  const hourNow = Math.floor(now / 600_000), asks = TRADE[s.trade].asks, free = s.batches.filter((b) => !b.full), byBatch = asks === "batch" && s.batches.length > 0, bt = byBatch ? free.find((b) => b.id === batch) ?? free[0] : undefined;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const days = useMemo(() => (byBatch ? (bt ? meets(bt, now, 6) : []) : choices(s.hours, now)), [s.hours, hourNow, bt]);
  const [iso, setIso] = useState(""), [time, setTime] = useState(""), [people, setPeople] = useState(2), [state, setState] = useState<"" | "busy" | "sent" | "failed" | "fix" | "how" | "draft">(""), [how, setHow] = useState<"" | "wa" | "call">("");
  const w = words(s, l), t = tr(l), d = days.find((x) => x.iso === iso) || days[0], tm = d?.times.includes(time) ? time : d?.times[0], x = sum(s, bag, step);
  const show = () => ticket(d.iso, tm!);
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
