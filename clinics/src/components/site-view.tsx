"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { LANGS, type Lang, type Site, type Tri } from "@/lib/types";
import { choices, clockText, dateText, dayName, openText, say, slotText, type Word } from "@/lib/say";
import { india, minutes, openState, showPhone } from "@/lib/rules";
import { vars, WORLD } from "@/lib/worlds";
import { Scene } from "./scenes";
import { Icon } from "./icons";

const LANG_NAMES: Record<Lang, string> = { en: "English", mr: "मराठी", hi: "हिंदी" };
type Props = { site: Site; slug: string; now: number; draft?: boolean; photoBase?: string; base?: string; ahead?: number };

export function SiteView({ site: s, slug, now: at, draft, photoBase = "/photo/", base = "", ahead = 0 }: Props) {
  const [l, setL] = useState<Lang>("en");
  const [now, setNow] = useState(at);
  const shift = useRef(0);
  useEffect(() => {
    shift.current = draft ? at - Date.now() : ahead; // a cached page is older than the visitor's clock, so only a test clock moves it
    const tick = () => setNow(Date.now() + (Math.abs(shift.current) > 600_000 ? shift.current : 0));
    tick();
    const t = setInterval(tick, 30_000);
    const want = new URLSearchParams(location.search).get("lang") as Lang | null;
    if (want && LANGS.includes(want)) setL(want);
    return () => clearInterval(t);
  }, [at, draft, ahead]);
  useEffect(() => { document.documentElement.lang = l; }, [l]);

  const w = (k: Word) => say(k, l);
  const t = (x: Tri) => x[l] || x.en || x.mr || x.hi;
  const open = openState(s.hours, now), today = india(now);
  const has = { hours: s.hours.some((h) => h.length), ask: s.ask && s.hours.some((h) => h.length), rates: s.rates.length > 0, services: s.services.length > 0, doctors: s.doctors.length > 0 };
  const wa = s.whatsapp ? `https://wa.me/${s.whatsapp.replace("+", "")}` : "";

  return (
    <div className={`site ${s.world}`} style={vars(s.world, s.tone)} lang={l}>
      <section className="hero" id="top">
        <Scene world={s.world} className="scene" />
        <header className="bar0">
          <a className="brand" href="#top">{t(s.name) || "…"}</a>
          <nav aria-label={w("menu")}>
            {has.hours && <a href="#timings">{w("timings")}</a>}{has.services && <a href="#services">{w("services")}</a>}{has.rates && <a href="#rates">{w("rates")}</a>}<a href="#find">{w("find")}</a>
          </nav>
          <div className="langs" role="group" aria-label={w("lang")}>{LANGS.map((x) => <button key={x} type="button" lang={x} aria-pressed={x === l} onClick={() => setL(x)}>{x === "en" ? "EN" : LANG_NAMES[x]}</button>)}</div>
        </header>
        <div className="words">
          {t(s.kind) && <p className="kind">{t(s.kind)}</p>}
          <h1>{t(s.tagline) || t(s.name)}</h1>
          {t(s.intro) && <p className="intro">{t(s.intro)}</p>}
          <div className="acts">{has.ask && <a className="btn" href="#timings">{w("ask")}</a>}{s.phone && <a className={`btn ${has.ask ? "two" : ""}`} href={`tel:${s.phone}`}>{w("call")} {showPhone(s.phone)}</a>}</div>
          {has.hours && <p className={`lamp ${open.open ? "on" : ""}`}><i />{openText(open, l)}</p>}
        </div>
      </section>

      {t(s.notice) && <p className="notice" role="note">{t(s.notice)}</p>}

      {has.hours && <section className="sec times" id="timings"><div className="in">
        <div><h2>{w("timings")}</h2><Week s={s} l={l} day={today.day} min={today.min} /></div>
        {has.ask && <Ask s={s} slug={slug} l={l} now={now} draft={draft} />}
      </div></section>}

      {has.services && <section className="sec tinted" id="services"><div className="in"><h2>{w("services")}</h2>
        <ul className="care">{s.services.map((x) => <li key={x.id}><Icon id={x.icon} /><div><h3>{t(x.title)}</h3><p>{t(x.line)}</p></div></li>)}</ul></div></section>}

      {has.rates && <Rates s={s} l={l} draft={draft} base={base} />}

      {has.doctors && <section className="sec docs" id="doctors"><div className="in"><h2>{w(s.doctors.length > 1 ? "doctors" : "doctor")}</h2>
        <ul className={`plates ${s.doctors.length === 1 ? "one" : ""}`}>{s.doctors.map((d) => <li key={d.id}><i /><i /><i /><i /><h3>{t(d.name)}</h3>{d.quals && <p className="quals" lang="en">{d.quals}</p>}<p>{t(d.role)}</p>{d.reg && <p className="reg">{w("reg")} {d.reg}{d.council && <span lang="en">, {d.council}</span>}</p>}</li>)}</ul></div></section>}

      <section className="sec tinted" id="find"><div className="in findus">
        <div><h2>{w("find")}</h2>
          <address>{t(s.address) || t(s.name)}</address>{t(s.landmark) && <p className="near">{t(s.landmark)}</p>}
          <div className="acts">{s.map && <a className="btn" href={s.map} target="_blank" rel="noopener noreferrer">{w("map")}</a>}{s.phone && <a className={`btn ${s.map ? "two" : ""}`} href={`tel:${s.phone}`}>{w("call")}</a>}{wa && <a className="btn two" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}</div>
          <p className="emer">{w("emergency")}</p></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {s.photo ? <img className="shot" src={`${photoBase}${s.photo}`} alt={`${w("photo")}: ${t(s.name)}`} loading="lazy" /> : <div className="shot"><Scene world={s.world} /></div>}
      </div></section>

      <footer><div className="in">
        <div><b>{t(s.name)}</b>{s.clinicReg && <p>{w("clinicReg")}: {s.clinicReg}</p>}<p>{w("ai")}</p></div>
        <details id="privacy"><summary>{w("privacy")}</summary><p>{w("privacyText")}</p></details>
        <p className="made"><a href="https://clinics.proveo.in" rel="noopener">{w("made")}</a><a href={`mailto:support@proveo.in?subject=${encodeURIComponent(`Report: ${slug}.proveo.in`)}`}>{w("report")}</a></p>
      </div></footer>

      <div className="dock">{s.phone && <a href={`tel:${s.phone}`}>{w("call")}</a>}{wa && <a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}{has.ask && <a className="main" href="#timings">{w("ask")}</a>}</div>
    </div>
  );
}

function Week({ s, l, day, min }: { s: Site; l: Lang; day: number; min: number }) {
  const all = s.hours.flat().flatMap(([a, b]) => [minutes(a), minutes(b)]);
  const lo = Math.max(0, Math.min(...all) - 30), hi = Math.min(1440, Math.max(...all) + 30), at = (m: number) => `${(((m - lo) / (hi - lo)) * 100).toFixed(2)}%`;
  return (<ol className="week">{[1, 2, 3, 4, 5, 6, 0].map((d) => (
    <li key={d} className={d === day ? "now" : ""} aria-current={d === day ? "date" : undefined}>
      <b>{dayName(d, l)}</b><span>{s.hours[d].length ? s.hours[d].map((x) => <span key={x[0]}>{slotText(x, l)}</span>) : say("closed", l)}</span>
      <i aria-hidden="true">{s.hours[d].map((x) => <u key={x[0]} style={{ left: at(minutes(x[0])), right: `calc(100% - ${at(minutes(x[1]))})` }} />)}{d === day && min > lo && min < hi && <em style={{ left: at(min) }} />}</i>
    </li>))}</ol>);
}

function Ask({ s, slug, l, now, draft }: { s: Site; slug: string; l: Lang; now: number; draft?: boolean }) {
  const hourNow = Math.floor(now / 600_000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const days = useMemo(() => choices(s.hours, now), [s.hours, hourNow]);
  const [iso, setIso] = useState(""), [time, setTime] = useState(""), [state, setState] = useState<"" | "busy" | "sent" | "failed" | "fix" | "draft">("");
  const w = (k: Word) => say(k, l), d = days.find((x) => x.iso === iso) || days[0], tm = d?.times.includes(time) ? time : d?.times[0];
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state === "sent") done.current?.focus(); }, [state]);
  if (!d) return null;
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), name = String(f.get("name") || "").trim(), phone = String(f.get("phone") || "").replace(/\D/g, "");
    if (name.length < 2 || phone.replace(/^(91|0)(?=\d{10}$)/, "").length !== 10) return setState("fix");
    if (draft) return setState("draft");
    setState("busy");
    const r = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, name, phone, day: d!.iso, time: tm, website: f.get("website") }) }).catch(() => null);
    setState(r?.ok ? "sent" : "failed");
  }
  if (state === "sent") return (<div className="ask" ref={done} tabIndex={-1} role="status"><h3>{w("sentTitle")}</h3><p className="slip">{dateText(d.iso, l, { weekday: "long", day: "numeric", month: "long" })}<br />{clockText(tm!, l)}</p><p>{w("sentText")}</p><button type="button" className="btn two" onClick={() => setState("")}>{w("another")}</button></div>);
  return (
    <form className="ask" onSubmit={send} noValidate>
      <h3>{w("ask")}</h3><p>{w("askLead")}</p>
      <fieldset><legend>{w("day")}</legend><div className="chips">{days.map((x) => <label key={x.iso}><input type="radio" name="day" checked={x.iso === d.iso} onChange={() => { setIso(x.iso); setTime(""); }} /><span><b>{dayName(x.day, l, true)}</b>{dateText(x.iso, l, { day: "numeric", month: "short" })}</span></label>)}</div></fieldset>
      <fieldset><legend>{w("time")}</legend><div className="chips slim">{d.times.map((x) => <label key={x}><input type="radio" name="time" checked={x === tm} onChange={() => setTime(x)} /><span>{clockText(x, l)}</span></label>)}</div></fieldset>
      <div className="two-up"><label>{w("yourName")}<input name="name" autoComplete="name" maxLength={60} /></label><label>{w("yourPhone")}<input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} /></label></div>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="btn" disabled={state === "busy"}>{state === "busy" ? w("sending") : w("send")}</button>
      <p className="msg" role="alert">{state === "fix" ? w("fix") : state === "failed" ? w("failed") : state === "draft" ? w("draftAsk") : ""}</p>
      <p className="fine">{w("noHealth")}</p>
    </form>);
}

function Rates({ s, l, draft, base }: { s: Site; l: Lang; draft?: boolean; base: string }) {
  const [q, setQ] = useState("");
  const w = (k: Word) => say(k, l), others = LANGS.filter((x) => x !== l);
  const list = s.rates.filter((r) => !q.trim() || LANGS.some((x) => r.name[x].toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <section className="sec board" id="rates"><div className="in">
      <div className="head"><h2>{w("rates")}</h2>{s.rates.length > 10 && <label className="find"><span>{w("search")}</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>}</div>
      {list.length ? <ul>{list.map((r) => <li key={r.id} className={r.check ? "check" : ""}><div><b>{r.name[l] || r.name.en}</b>{others.map((x) => r.name[x] && <span key={x} lang={x}>{r.name[x]}</span>)}</div><strong>{r.price === null ? w("onAsk") : <>{r.from && l === "en" && <small>{w("from")} </small>}₹{r.price.toLocaleString("en-IN")}{r.from && l !== "en" && <small> {w("from")}</small>}</>}</strong></li>)}</ul> : <p className="none">{w("none")}</p>}
      <p className="foot"><span>{w("bill")}</span>{s.ratesOn && <span>{w("asOn")} {dateText(s.ratesOn, l)}</span>}{!draft && <a href={`${base}/rates`}>{w("print")}</a>}</p>
    </div></section>);
}

/** What visitors see when a plan has lapsed: enough to reach the clinic, nothing more. */
export function Resting({ site: s }: { site: Site }) {
  const [l, setL] = useState<Lang>("en");
  const t = (x: Tri) => x[l] || x.en;
  return (
    <div className="site resting" style={vars(s.world, s.tone)} lang={l}>
      <div className="langs" role="group" aria-label={say("lang", l)}>{LANGS.map((x) => <button key={x} type="button" lang={x} aria-pressed={x === l} onClick={() => setL(x)}>{x === "en" ? "EN" : LANG_NAMES[x]}</button>)}</div>
      <main><div className="signboard"><b>{t(s.name)}</b><span>{t(s.kind)}</span></div><div className="slats"><div><h1>{say("resting", l)}</h1><p>{say("restingText", l)}</p>{s.phone && <a className="btn" href={`tel:${s.phone}`}>{say("call", l)} {showPhone(s.phone)}</a>}{t(s.address) && <p>{t(s.address)}</p>}</div></div></main>
    </div>);
}
export const worldName = (id: Site["world"]) => WORLD[id].name;
