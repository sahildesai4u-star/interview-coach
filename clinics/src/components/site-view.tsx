"use client";
import type React from "react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { LANGS, type Lang, type SectionId, type Site, type Tri } from "@/lib/types";
import { GOOD_NAME, PAY_NAME, SPOKEN_NAME } from "@/lib/looks";
import { choices, clockText, dateText, dayName, openText, say, slotText, type Word } from "@/lib/say";
import { india, minutes, openState, showPhone } from "@/lib/rules";
import { vars, WORLD } from "@/lib/worlds";
import { Scene } from "./scenes";
import { Icon } from "./icons";
import { Motif } from "./motif";

const LANG_NAMES: Record<Lang, string> = { en: "English", mr: "मराठी", hi: "हिंदी" };
type Props = { site: Site; slug: string; now: number; draft?: boolean; photoBase?: string; base?: string; ahead?: number; wa?: boolean };

/** Evening by the clinic's clock: after 6 and before 7 in the morning. */
const isEvening = (min: number) => min >= 1080 || min < 420;

export function SiteView({ site: s, slug, now: at, draft, photoBase = "/photo/", base = "", ahead = 0, wa: byWa = false }: Props) {
  const [picked, setPicked] = useState<Lang | null>(null), [play, setPlay] = useState(0), [big, setBig] = useState(-1);
  const [now, setNow] = useState(at);
  const shift = useRef(0), root = useRef<HTMLDivElement>(null);
  const l: Lang = picked && s.langs.includes(picked) ? picked : s.langs[0];
  useEffect(() => {
    shift.current = draft ? at - Date.now() : ahead; // a cached page is older than the visitor's clock, so only a test clock moves it
    const tick = () => setNow(Date.now() + (Math.abs(shift.current) > 600_000 ? shift.current : 0));
    tick();
    const t = setInterval(tick, 30_000);
    const want = new URLSearchParams(location.search).get("lang") as Lang | null;
    if (want && LANGS.includes(want)) setPicked(want);
    return () => clearInterval(t);
  }, [at, draft, ahead]);
  useEffect(() => { document.documentElement.lang = l; }, [l]);
  // The drawing leans a little with the pointer. Only with a mouse, and only when the clinic chose lively motion.
  useEffect(() => {
    const el = root.current;
    if (!el || s.motion !== "lively" || !matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)").matches) return;
    let frame = 0;
    const on = (e: PointerEvent) => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { el.style.setProperty("--px", ((e.clientX / innerWidth) * 2 - 1).toFixed(3)); el.style.setProperty("--py", ((e.clientY / innerHeight) * 2 - 1).toFixed(3)); }); };
    const hero = el.querySelector(".hero") as HTMLElement | null;
    hero?.addEventListener("pointermove", on);
    return () => { cancelAnimationFrame(frame); hero?.removeEventListener("pointermove", on); };
  }, [s.motion]);

  const w = (k: Word) => say(k, l);
  const t = (x: Tri) => x[l] || x.en || x.mr || x.hi;
  const open = openState(s.hours, now), today = india(now), tone: 0 | 1 = s.clock ? (isEvening(today.min) ? 1 : 0) : s.tone;
  const show = (x: SectionId) => !s.hidden.includes(x);
  const has: Record<SectionId, boolean> = {
    timings: show("timings") && s.hours.some((h) => h.length), services: show("services") && s.services.length > 0, rates: show("rates") && s.rates.length > 0, doctors: s.doctors.length > 0,
    photos: show("photos") && s.photos.length > 0, good: show("good") && s.good.length + s.pays.length + s.spoken.length > 0, faq: show("faq") && s.faq.length > 0, find: true,
  };
  const ask = s.ask && has.timings;
  const wa = s.whatsapp ? `https://wa.me/${s.whatsapp.replace("+", "")}` : "";
  const opening = s.opening === "photo" && !s.photo ? "side" : s.opening;
  const pic = (f: string) => `${photoBase}${f}`;

  // The three ways to reach the clinic. The one the clinic prefers comes first.
  const ways = [ask && { id: "ask", text: w("ask"), short: w("ask"), href: "#timings" }, s.phone && { id: "call", text: `${w("call")} ${showPhone(s.phone)}`, short: w("call"), href: `tel:${s.phone}` }, wa && { id: "whatsapp", text: "WhatsApp", short: "WhatsApp", href: wa }]
    .filter((x): x is { id: string; text: string; short: string; href: string } => Boolean(x)).sort((a, b) => Number(b.id === s.first) - Number(a.id === s.first));
  const out = (href: string) => (href.startsWith("https") ? { target: "_blank", rel: "noopener noreferrer" } : {});

  const PART: Record<SectionId, () => React.ReactNode> = {
    timings: () => <section key="timings" className="sec times" id="timings"><div className="in"><div><h2>{w("timings")}</h2><Week s={s} l={l} day={today.day} min={today.min} /></div>{ask && <Ask s={s} slug={slug} l={l} now={now} draft={draft} byWa={byWa} />}</div></section>,
    services: () => <section key="services" className="sec tinted" id="services"><div className="in"><h2>{w("services")}</h2><ul className="care">{s.services.map((x) => <li key={x.id}><Icon id={x.icon} /><div><h3>{t(x.title)}</h3><p>{t(x.line)}</p></div></li>)}</ul></div></section>,
    rates: () => <Rates key="rates" s={s} l={l} draft={draft} base={base} />,
    doctors: () => <section key="doctors" className="sec docs" id="doctors"><div className="in"><h2>{w(s.doctors.length > 1 ? "doctors" : "doctor")}</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <ul className={`plates ${s.doctors.length === 1 ? "one" : ""}`}>{s.doctors.map((d) => <li key={d.id} className={d.photo ? "faced" : ""}><i /><i /><i /><i />{d.photo && <img src={pic(d.photo)} alt="" loading="lazy" />}<div><h3>{t(d.name)}</h3>{d.quals && <p className="quals" lang="en">{d.quals}</p>}<p>{t(d.role)}</p>{d.reg && <p className="reg">{w("reg")} {d.reg}{d.council && <span lang="en">, {d.council}</span>}</p>}</div></li>)}</ul></div></section>,
    photos: () => <section key="photos" className="sec shots" id="photos"><div className="in"><h2>{w("photos")}</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <ul className={`wall n${Math.min(s.photos.length, 5)}`}>{s.photos.map((x, i) => <li key={x.id}><button type="button" aria-label={`${w("bigger")}: ${t(x.caption) || i + 1}`} onClick={() => setBig(i)}><img src={pic(x.file)} alt={t(x.caption)} loading="lazy" /></button>{t(x.caption) && <span>{t(x.caption)}</span>}</li>)}</ul></div></section>,
    good: () => <section key="good" className="sec tinted" id="good"><div className="in"><h2>{w("good")}</h2><div className="goods">
      {s.good.length > 0 && <div><h3>{w("atclinic")}</h3><ul>{s.good.map((x) => <li key={x}>{t(GOOD_NAME[x])}</li>)}</ul></div>}{s.pays.length > 0 && <div><h3>{w("pays")}</h3><ul>{s.pays.map((x) => <li key={x}>{t(PAY_NAME[x])}</li>)}</ul></div>}{s.spoken.length > 0 && <div><h3>{w("spoken")}</h3><ul>{s.spoken.map((x) => <li key={x}>{t(SPOKEN_NAME[x])}</li>)}</ul></div>}</div></div></section>,
    faq: () => <section key="faq" className="sec" id="faq"><div className="in asked"><h2>{w("faq")}</h2><div>{s.faq.map((x) => <details key={x.id}><summary>{t(x.q)}</summary><p>{t(x.a)}</p></details>)}</div></div></section>,
    find: () => <section key="find" className="sec tinted" id="find"><div className="in findus">
      <div><h2>{w("find")}</h2>
        <address>{t(s.address) || t(s.name)}</address>{t(s.landmark) && <p className="near">{t(s.landmark)}</p>}
        <div className="acts">{s.map && <a className="btn" href={s.map} target="_blank" rel="noopener noreferrer">{w("map")}</a>}{s.phone && <a className={`btn ${s.map ? "two" : ""}`} href={`tel:${s.phone}`}>{w("call")}</a>}{wa && <a className="btn two" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}</div>
        {s.reviews && <p className="revs"><a href={s.reviews} target="_blank" rel="noopener noreferrer">{w("reviews")}</a></p>}
        <p className="emer">{w("emergency")}</p></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {s.photo && opening !== "photo" ? <img className="shot" src={pic(s.photo)} alt={`${w("photo")}: ${t(s.name)}`} loading="lazy" /> : <div className="shot"><Scene world={s.world} /></div>}
    </div></section>,
  };
  const parts = s.order.filter((x) => has[x]), menu = parts.filter((x) => ["timings", "services", "rates", "doctors", "photos", "find"].includes(x)).slice(0, 5);
  const label = (x: SectionId) => (x === "doctors" ? w(s.doctors.length > 1 ? "doctors" : "doctor") : x === "photos" ? w("photo") : w(x as Word));

  return (
    <div ref={root} className={`site ${s.world} ${s.motion} ${s.corners}`} style={vars(s.world, tone, s)} lang={l}>
      <section className={`hero o-${opening}`} id="top">
        <div className="scenewrap" onClick={() => setPlay((n) => n + 1)}><Scene key={`${s.world}${play}`} world={s.world} className="scene" /></div>
        <header className="bar0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <a className="brand" href="#top">{s.logo && <img src={pic(s.logo)} alt="" />}<span>{t(s.name) || "…"}</span></a>
          <nav aria-label={w("menu")}>{menu.map((x) => <a key={x} href={`#${x}`}>{label(x)}</a>)}</nav>
          {s.langs.length > 1 && <div className="langs" role="group" aria-label={w("lang")}>{s.langs.map((x) => <button key={x} type="button" lang={x} aria-pressed={x === l} onClick={() => setPicked(x)}>{x === "en" ? "EN" : LANG_NAMES[x]}</button>)}</div>}
        </header>
        <div className="words">
          {t(s.kind) && <p className="kind">{t(s.kind)}</p>}
          <h1 key={l}>{t(s.tagline) || t(s.name)}</h1>
          {t(s.intro) && <p className="intro">{t(s.intro)}</p>}
          <div className="acts">{ways.slice(0, 2).map((x, i) => <a key={x.id} className={`btn ${i ? "two" : ""}`} href={x.href} {...out(x.href)}>{x.text}</a>)}</div>
          {has.timings && <p className={`lamp ${open.open ? "on" : ""}`}><i />{openText(open, l)}</p>}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {opening === "photo" && <img className="archpic" src={pic(s.photo)} alt={`${w("photo")}: ${t(s.name)}`} />}
      </section>

      {t(s.notice) && <p className="notice" role="note">{t(s.notice)}</p>}
      {parts.map((x) => PART[x]())}

      <footer><div className="edge"><Motif world={s.world} a="currentColor" b="currentColor" /></div><div className="in">
        <div><b>{t(s.name)}</b>{s.clinicReg && <p>{w("clinicReg")}: {s.clinicReg}</p>}<p>{w("ai")}</p></div>
        {(s.links.instagram || s.links.facebook || s.links.youtube) && <p className="made">{(["instagram", "facebook", "youtube"] as const).map((x) => s.links[x] && <a key={x} href={s.links[x]} target="_blank" rel="noopener noreferrer">{{ instagram: "Instagram", facebook: "Facebook", youtube: "YouTube" }[x]}</a>)}</p>}
        <details id="privacy"><summary>{w("privacy")}</summary><p>{w("privacyText")}</p></details>
        <p className="made"><a href="https://clinics.proveo.in" rel="noopener">{w("made")}</a><a href={`mailto:support@proveo.in?subject=${encodeURIComponent(`Report: ${slug}.proveo.in`)}`}>{w("report")}</a></p>
      </div></footer>

      <div className="dock">{[...ways].reverse().map((x, i, all) => <a key={x.id} className={i === all.length - 1 ? "main" : ""} href={x.href} {...out(x.href)}>{x.short}</a>)}</div>
      {big >= 0 && s.photos[big] && <Look src={pic(s.photos[big].file)} text={t(s.photos[big].caption)} close={w("close")} done={() => setBig(-1)} />}
    </div>
  );
}

function Look({ src, text, close, done }: { src: string; text: string; close: string; done: () => void }) {
  const d = useRef<HTMLDialogElement>(null);
  useEffect(() => { d.current?.showModal(); }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <dialog ref={d} className="look" onClose={done} onClick={(e) => { if (e.target === d.current) d.current?.close(); }}><img src={src} alt={text} /><p>{text}<button type="button" className="btn" onClick={() => d.current?.close()}>{close}</button></p></dialog>;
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

function Ask({ s, slug, l, now, draft, byWa }: { s: Site; slug: string; l: Lang; now: number; draft?: boolean; byWa: boolean }) {
  const hourNow = Math.floor(now / 600_000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const days = useMemo(() => choices(s.hours, now), [s.hours, hourNow]);
  const [iso, setIso] = useState(""), [time, setTime] = useState(""), [state, setState] = useState<"" | "busy" | "sent" | "failed" | "fix" | "how" | "draft">(""), [how, setHow] = useState<"" | "wa" | "call">("");
  const w = (k: Word) => say(k, l), d = days.find((x) => x.iso === iso) || days[0], tm = d?.times.includes(time) ? time : d?.times[0];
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
    const r = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, name, phone, day: d!.iso, time: tm, wa: byWa && how === "wa", lang: l, website: f.get("website") }) }).catch(() => null);
    setState(r?.ok ? "sent" : "failed");
  }
  if (state === "sent") return (<div className="ask" ref={done} tabIndex={-1} role="status"><h3>{w("sentTitle")}</h3><Ticket s={s} l={l} iso={d.iso} time={tm!} /><p>{w(how === "wa" && byWa ? "sentWa" : "sentText")}</p><button type="button" className="btn two" onClick={() => setState("")}>{w("another")}</button></div>);
  return (
    <form className="ask" onSubmit={send} noValidate>
      <h3>{w("ask")}</h3><p>{w(byWa ? "askLead2" : "askLead")}</p><Ticket s={s} l={l} iso={d.iso} time={tm!} />
      <fieldset><legend>{w("day")}</legend><div className="chips">{days.map((x) => <label key={x.iso}><input type="radio" name="day" checked={x.iso === d.iso} onChange={() => { setIso(x.iso); setTime(""); }} /><span><b>{dayName(x.day, l, true)}</b>{dateText(x.iso, l, { day: "numeric", month: "short" })}</span></label>)}</div></fieldset>
      <fieldset><legend>{w("time")}</legend><div className="chips slim">{d.times.map((x) => <label key={x}><input type="radio" name="time" checked={x === tm} onChange={() => setTime(x)} /><span>{clockText(x, l)}</span></label>)}</div></fieldset>
      <div className="two-up"><label>{w("yourName")}<input name="name" autoComplete="name" maxLength={60} /></label><label>{w("yourPhone")}<input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} /></label></div>
      {byWa && <fieldset><legend>{w("how")}</legend><div className="chips slim">{(["wa", "call"] as const).map((x) => <label key={x}><input type="radio" name="how" checked={how === x} onChange={() => { setHow(x); if (state === "how") setState(""); }} /><span>{w(x === "wa" ? "byWa" : "byCall")}</span></label>)}</div>{how === "wa" && <p className="fine wanote">{w("waNote")}</p>}</fieldset>}
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="btn" disabled={state === "busy"}>{state === "busy" ? w("sending") : w("send")}</button>
      <p className="msg" role="alert">{state === "fix" ? w("fix") : state === "how" ? w("pickHow") : state === "failed" ? w("failed") : state === "draft" ? w("draftAsk") : ""}</p>
      <p className="fine">{w("noHealth")}</p>
    </form>);
}

/** The chosen day and hour over the clinic's own drawing, which turns to evening for an evening visit. */
function Ticket({ s, l, iso, time }: { s: Site; l: Lang; iso: string; time: string }) {
  const m = minutes(time), late = isEvening(m) ? 1 : 0, along = Math.min(1, Math.max(0, (m - 420) / 840));
  return (<div className="ticket" style={{ ...vars(s.world, late, s), "--sun": along.toFixed(3) } as React.CSSProperties}><Scene world={s.world} /><i aria-hidden="true" /><p aria-live="polite">{dateText(iso, l, { weekday: "long", day: "numeric", month: "long" })}<b>{clockText(time, l)}</b></p></div>);
}

function Rates({ s, l, draft, base }: { s: Site; l: Lang; draft?: boolean; base: string }) {
  const [q, setQ] = useState("");
  const w = (k: Word) => say(k, l), others = s.langs.filter((x) => x !== l);
  const list = s.rates.filter((r) => !q.trim() || s.langs.some((x) => r.name[x].toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <section className="sec board" id="rates"><div className="edge"><Motif world={s.world} a="currentColor" b="currentColor" /></div><div className="in">
      <div className="head"><h2>{w("rates")}</h2>{s.rates.length > 10 && <label className="find"><span>{w("search")}</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>}</div>
      {list.length ? <ul>{list.map((r) => <li key={r.id} className={r.check ? "check" : ""}><div><b>{r.name[l] || r.name.en}</b>{others.map((x) => r.name[x] && <span key={x} lang={x}>{r.name[x]}</span>)}</div><strong>{r.price === null ? w("onAsk") : <>{r.from && l === "en" && <small>{w("from")} </small>}₹{r.price.toLocaleString("en-IN")}{r.from && l !== "en" && <small> {w("from")}</small>}</>}</strong></li>)}</ul> : <p className="none">{w("none")}</p>}
      <p className="foot"><span>{w("bill")}</span>{s.ratesOn && <span>{w("asOn")} {dateText(s.ratesOn, l)}</span>}{!draft && <a href={`${base}/rates`}>{w("print")}</a>}</p>
    </div></section>);
}

/** What visitors see when a plan has lapsed: enough to reach the clinic, nothing more. */
export function Resting({ site: s }: { site: Site }) {
  const [l, setL] = useState<Lang>(s.langs[0]);
  const t = (x: Tri) => x[l] || x.en;
  return (
    <div className="site resting" style={vars(s.world, s.tone, s)} lang={l}>
      <div className="langs" role="group" aria-label={say("lang", l)}>{s.langs.map((x) => <button key={x} type="button" lang={x} aria-pressed={x === l} onClick={() => setL(x)}>{x === "en" ? "EN" : LANG_NAMES[x]}</button>)}</div>
      <main><div className="signboard"><b>{t(s.name)}</b><span>{t(s.kind)}</span></div><div className="slats"><div><h1>{say("resting", l)}</h1><p>{say("restingText", l)}</p>{s.phone && <a className="btn" href={`tel:${s.phone}`}>{say("call", l)} {showPhone(s.phone)}</a>}{t(s.address) && <p>{t(s.address)}</p>}</div></div></main>
    </div>);
}
export const worldName = (id: Site["world"]) => WORLD[id].name;
