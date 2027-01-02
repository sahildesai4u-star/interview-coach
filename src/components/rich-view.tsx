"use client";
import type React from "react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { LANGS, type Batch, type Lang, type Rate, type Rich, type SectionId, type Site, type Tri } from "@/lib/types";
import { priceAt, sum } from "@/lib/about";
import { GOOD_NAME, LETTER, PAY_NAME, SPOKEN_NAME } from "@/lib/looks";
import { clockText, dateText, dayName, lasts, meets, openText, say, slotText, type Word } from "@/lib/say";
import { HEADS, rsay, type RWord } from "@/lib/say-rich";
import { LETTERS_FOR } from "@/rich/letters-for";
import { TRADE } from "@/lib/trades";
import { india, minutes, openState, showPhone } from "@/lib/time";
import { FACTS } from "@/rich/idea-facts";
import { IDEA, ROOMS, touched, useArt } from "./art";
import { Bit, Grow, Growing, lightAt, paint, PlaceStrip, skyVars, Stage, Wire } from "./rich-stage";
import { Spot, Uniform } from "./rich-spot";
import type { SpotId } from "@/rich/spots";
import { GOOD_SPOT, ICON_SPOT, PAY_SPOT, SPOKEN_LETTER, spotOf, spotsFor } from "@/rich/spot-for";
import { Ask, isEvening, nextBatch, running, type Bag } from "./ask";

const LANG_NAMES: Record<Lang, string> = { en: "English", mr: "मराठी", hi: "हिंदी" };
export type RichProps = { site: Site; slug: string; now: number; draft?: boolean; photoBase?: string; base?: string; ahead?: number; wa?: boolean };
const rs = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** A long headline is set smaller, so that it keeps to three or four lines and off the drawing. */
const fit = (h: string) => { const n = h.replace(/\p{M}/gu, "").length; return { "--hs": n > 46 ? 0.66 : n > 38 ? 0.75 : n > 29 ? 0.86 : 1 } as React.CSSProperties; };
/** Which colour each part stands on. A page never has the same ground twice in a row. */
const GROUNDS: Record<Rich["dress"], string[]> = { fields: ["f1", "bg", "f0", "f2", "bg", "f3", "dk", "f1", "bg", "f2"], paper: ["bg", "f2", "bg", "f0", "bg", "f1", "bg", "f3"], bold: ["dk", "f0", "f1", "bg", "f2", "dk", "f3", "f0", "bg"] };

export function RichView({ site: s, slug, now: at, draft, photoBase = "/photo/", base = "", ahead = 0, wa: byWa = false }: RichProps) {
  const r = s.rich!, I = FACTS[r.idea], T = TRADE[s.trade], uid = `r${r.seed}${r.idea}`;
  const [picked, setPicked] = useState<Lang | null>(null), [gust, setGust] = useState(0), [redraw, setRedraw] = useState(0), [big, setBig] = useState(-1), [bag, setBag] = useState<Bag>({}), [area, setArea] = useState(""), [batch1, setBatch] = useState(""), [step, setStep] = useState(() => Math.min(1, Math.max(0, s.sizes.steps.length - 1))), [way, setWay] = useState(() => s.finder.ways[0]?.id ?? ""), [now, setNow] = useState(at);
  const shift = useRef(0), root = useRef<HTMLDivElement>(null), l: Lang = picked && s.langs.includes(picked) ? picked : s.langs[0];
  useEffect(() => {
    shift.current = draft ? at - Date.now() : ahead;
    const tick = () => setNow(Date.now() + (Math.abs(shift.current) > 600_000 ? shift.current : 0)); tick();
    const t = setInterval(tick, 30_000), want = new URLSearchParams(location.search).get("lang") as Lang | null;
    if (want && LANGS.includes(want)) setPicked(want);
    return () => clearInterval(t);
  }, [at, draft, ahead]);
  useEffect(() => { document.documentElement.lang = l; }, [l]);
  // Whoever starts to use the page may soon tap something that draws.
  useEffect(() => touched(() => { IDEA[r.idea].get().catch(() => {}); }), [r.idea]);
  // The thread down the side grows as the page is read.
  useEffect(() => { const el = root.current; if (!el) return; let f = 0; const on = () => { cancelAnimationFrame(f); f = requestAnimationFrame(() => { const b = el.getBoundingClientRect(), all = Math.max(1, b.height - innerHeight); el.style.setProperty("--read", Math.min(1, Math.max(0, -b.top / all)).toFixed(4)); el.classList.toggle("past", -b.top > innerHeight * 0.75); }); }; on(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); return () => { cancelAnimationFrame(f); removeEventListener("scroll", on); removeEventListener("resize", on); }; }, []);

  const clinic = s.trade === "clinic", w = (k: Word) => say(k, l, s.trade), rw = (k: RWord) => rsay(k, l), t = (x?: Tri) => (x ? x[l] || x.en || x.mr || x.hi : "");
  const open = openState(s.hours, now), today = india(now), evening = s.clock && isEvening(today.min), show = (x: SectionId) => !s.hidden.includes(x), counter = T.shows === "counter";
  const has: Record<SectionId, boolean> = {
    offers: show("offers") && running(s, now).length > 0, batches: show("batches") && s.batches.some((b) => b.days.length > 0 && b.from), areas: show("areas") && s.areas.length > 0, praise: show("praise") && s.praise.some((x) => x.ok), timings: show("timings") && s.hours.some((h) => h.length), services: show("services") && s.services.length > 0, rates: show("rates") && s.rates.length > 0,
    doctors: s.doctors.length > 0, photos: show("photos") && s.photos.length > 0, good: show("good") && s.good.length + s.pays.length + s.spoken.length > 0, faq: show("faq") && s.faq.length > 0, finder: show("finder") && s.finder.ways.length > 1, plan: show("plan") && s.plan.steps.length > 1, find: true,
  };
  const askInBatches = T.asks === "batch" && has.batches, ask = s.ask && T.asks !== "" && (askInBatches ? s.batches.some((b) => !b.full) : has.timings), wa = s.whatsapp ? `https://wa.me/${s.whatsapp.replace("+", "")}` : "", pic = (f: string) => `${photoBase}${f}`, out = (h: string) => (h.startsWith("https") ? { target: "_blank", rel: "noopener noreferrer" } : {});
  const head = (id: SectionId, fallback: string, sub = "") => { const h = s.heads[id], d = HEADS[s.trade]?.[id]; return <div className="rh"><h2>{t(h?.h) || (d ? d[{ en: 0, mr: 1, hi: 2 }[l]] : fallback)}</h2>{(t(h?.p) || sub) && <p className="lede">{t(h?.p) || sub}</p>}</div>; };
  const x = sum(s, bag, step), batch = batch1 || nextBatch(s, now), put = (ids: string[]) => setBag((b) => ({ ...b, ...Object.fromEntries(ids.filter((i) => s.rates.some((q) => q.id === i && !q.out)).map((i) => [i, b[i] || 1])) }));
  const ways = [ask && { id: "ask", text: w("ask"), short: w("ask"), href: "#ask" }, counter && has.rates && { id: "menu", text: w("rates"), short: w("rates"), href: "#rates" }, s.phone && { id: "call", text: `${w("call")} ${showPhone(s.phone)}`, short: w("call"), href: `tel:${s.phone}` }, wa && { id: "whatsapp", text: "WhatsApp", short: "WhatsApp", href: wa }]
    .filter((q): q is { id: string; text: string; short: string; href: string } => Boolean(q)).sort((a, b) => Number(b.id === "menu") - Number(a.id === "menu") || Number(b.id === s.first) - Number(a.id === s.first)).slice(0, 3);
  const ticket = (iso: string, time: string) => <Hour rich={r} site={s} l={l} iso={iso} time={time} mins={x.mins} uid={uid} />;
  const form = ask ? <Ask s={s} slug={slug} l={l} now={now} draft={draft} byWa={byWa} bag={bag} area={area} setArea={setArea} batch={batch} setBatch={setBatch} ticket={ticket} step={step} /> : null;
  const choose = (id: string) => { setWay(id); if (id) requestAnimationFrame(() => root.current?.querySelector(".answer")?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" })); };
  const tap = (el: Element) => { setGust((n) => n + 1); if (r.idea === "hand") IDEA.hand.get().then(() => setRedraw((n) => n + 1), () => {}); /* the hand is drawn again once its code is here */ const room = r.idea === "house" ? el.closest("[data-room]")?.getAttribute("data-room") : null, hit = room && s.finder.ways.find((q) => q.room === room); if (hit && has.finder) { setWay(hit.id); document.getElementById("finder")?.scrollIntoView(); } };

  const PART: Record<SectionId, () => React.ReactNode> = {
    offers: () => <><Wire rich={r} className="top" /><ul className="tags">{running(s, now).map((o, i) => <li key={o.id}><Bit rich={r} i={i} size={54} /><p>{t(o.text)}</p><span>{l === "en" ? `${w("till")} ${dateText(o.till, l, { day: "numeric", month: "long" })}` : `${dateText(o.till, l, { day: "numeric", month: "long" })} ${w("till")}`}</span></li>)}</ul></>,
    finder: () => <Finder {...{ s, l, r, way, choose, bag, step, put, setBatch, head: head("finder", t(s.finder.ask) || w("ask"), rw(r.idea === "house" && s.finder.ways.some((q) => q.room) ? "tapRoom" : "pickOne")) }} />,
    rates: () => <Prices {...{ s, l, r, bag, setBag, step, setStep, base, draft, pic, head: head("rates", w("rates"), t(s.sizes.ask) || clinic || T.shows === "board" ? "" : w("pickHint")) }} />,
    plan: () => <Planner {...{ s, l, r, now, wa, draft, head: head("plan", t(s.plan.title)) }} />,
    batches: () => <Timetable {...{ s, l, r, now, picked: batch, pick: setBatch, head: head("batches", w("batches")) }}>{askInBatches && form}</Timetable>,
    timings: () => <div className="two"><div>{head("timings", w("timings"))}<p className={`big ${open.open ? "on" : ""}`}><i />{openText(open, l)}</p><Week s={s} l={l} day={today.day} min={today.min} /></div>{form && !askInBatches ? form : <div className="view" style={cssOf(skyVars(r, lightAt(today.min)))}><Stage rich={r} trade={s.trade} light={lightAt(today.min)} id={`${uid}n`} /></div>}</div>,
    services: () => <>{head("services", clinic ? w("services") : rw("weDo"))}<div className="hung"><Wire rich={r} className="over" /><ul className={`do n${Math.min(4, s.services.length)}`}>{s.services.map((q, i) => <li key={q.id} style={{ "--i": i } as React.CSSProperties}><Spot id={spotOf(q.title.en, s.trade) ?? ICON_SPOT[q.icon]} size={96} /><h3>{t(q.title)}</h3><p>{t(q.line)}</p></li>)}</ul></div></>,
    areas: () => <>{head("areas", w("areas"))}<div className="route"><Wire rich={r} className="over" /><ol>{s.areas.map((q, i) => <li key={q.id}><button type="button" aria-pressed={q.id === area} onClick={() => { setArea(q.id === area ? "" : q.id); if (q.id !== area && ask) document.getElementById("ask")?.scrollIntoView({ block: "center" }); }}><Bit rich={r} i={i} size={52} /><span>{t(q.name)}</span></button></li>)}</ol></div><p className="after">{w("elsewhere")}</p></>,
    doctors: () => <div className={s.doctors.length < 3 ? "lead" : ""}>{head("doctors", w(s.doctors.length > 1 ? "doctors" : "doctor"))}<ul className={`people n${Math.min(4, s.doctors.length)}`}>{s.doctors.map((d, i) => <li key={d.id}><div className="face">{d.photo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={pic(d.photo)} alt="" loading="lazy" /> : <Uniform trade={s.trade} i={i} letter={(t(d.name).replace(/^(dr|डॉ)\.?\s*/i, "").match(/\p{L}\p{M}*/u) ?? [""])[0]} />}</div><h3>{t(d.name)}</h3><p>{t(d.role)}</p>{d.quals && <p className="small" lang="en">{d.quals}</p>}{d.reg && <p className="small">{w("reg")} {d.reg}{d.council && <span lang="en">, {d.council}</span>}</p>}</li>)}</ul></div>,
    photos: () => <>{head("photos", w("photos"))}{/* eslint-disable-next-line @next/next/no-img-element */}<ul className={`wall n${Math.min(s.photos.length, 5)}`}>{s.photos.map((q, i) => <li key={q.id}><button type="button" aria-label={`${w("bigger")}: ${t(q.caption) || i + 1}`} onClick={() => setBig(i)}><img src={pic(q.file)} alt={t(q.caption)} loading="lazy" /></button>{t(q.caption) && <span>{t(q.caption)}</span>}</li>)}</ul></>,
    praise: () => <>{head("praise", w("praise"))}<ul className="said">{s.praise.filter((q) => q.ok).map((q, i) => <li key={q.id}><Bit rich={r} i={i} size={46} /><blockquote>{q.text}</blockquote><p><b>{q.by}</b>{q.when && `, ${q.when}`}</p></li>)}</ul><p className="after small">{w("praiseNote")}{s.reviews && <> <a href={s.reviews} target="_blank" rel="noopener noreferrer">{w("reviews")}</a></>}</p></>,
    good: () => <>{head("good", w("good"))}<div className="know">{([["good", w("atclinic"), s.good.map((q) => [t(GOOD_NAME[q]), <Spot key="p" id={GOOD_SPOT[q]} size={58} />])], ["pays", w("pays"), s.pays.map((q) => [t(PAY_NAME[q]), <Spot key="p" id={PAY_SPOT[q]} size={58} />])], ["spoken", w("spoken"), s.spoken.map((q) => [t(SPOKEN_NAME[q]), <span key="p" className="spot letter" lang={q} aria-hidden="true">{SPOKEN_LETTER[q]}</span>])]] as [string, string, [string, React.ReactNode][]][]).filter(([, , q]) => q.length).map(([k, h, q]) => <div key={k} className={`kn-${k}`}><h3>{h}</h3><ul>{q.map(([y, pic]) => <li key={y}>{pic}{y}</li>)}</ul></div>)}</div></>,
    faq: () => s.faq.length < 4 ? <div className="two chat">{head("faq", w("faq"))}<dl>{s.faq.map((q) => <div key={q.id}><dt>{t(q.q)}</dt><dd>{t(q.a)}</dd></div>)}</dl></div> : <div className="two faq">{head("faq", w("faq"))}<div>{s.faq.map((q) => <details key={q.id}><summary>{t(q.q)}</summary><p>{t(q.a)}</p></details>)}</div></div>,
    find: () => <div className="two where"><div>{head("find", w("find"))}<address>{t(s.address) || t(s.name)}</address>{t(s.landmark) && <p className="near">{t(s.landmark)}</p>}<div className="acts">{s.map && <a className="b" href={s.map} target="_blank" rel="noopener noreferrer">{w("map")}</a>}{s.phone && <a className={`b ${s.map ? "two" : ""}`} href={`tel:${s.phone}`}>{w("call")}</a>}{wa && <a className="b two" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}</div>{s.reviews && !has.praise && <p className="after"><a href={s.reviews} target="_blank" rel="noopener noreferrer">{w("reviews")}</a></p>}{clinic && <p className="emer">{w("emergency")}</p>}</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="view" style={cssOf(skyVars(r, lightAt(today.min)))}>{s.photo ? <img src={pic(s.photo)} alt={`${w("photo")}: ${t(s.name)}`} loading="lazy" /> : <PlaceStrip rich={r} trade={s.trade} light={lightAt(today.min)} id={`${uid}p`} />}</div></div>,
  };
  const parts = s.order.filter((q) => has[q]), menu = parts.filter((q) => ["batches", "finder", "rates", "timings", "plan", "areas", "doctors", "photos", "find"].includes(q) && !(q === "finder" && !t(s.heads.finder?.h))).filter((q) => q !== "finder" && q !== "plan").slice(0, 5);
  const label = (q: SectionId) => (q === "doctors" ? w(s.doctors.length > 1 ? "doctors" : "doctor") : q === "photos" ? w("photo") : w(q as Word));
  const G = GROUNDS[r.dress], font = LETTER[(s.letters || LETTERS_FOR[r.family]) as keyof typeof LETTER];
  const style = { "--font": font.css, "--fw": font.weight, ...(font === LETTER.modak ? { "--nf": "Hind", "--nw": 700 } : {}) } as React.CSSProperties;
  return (
    <div ref={root} className={`rich ${uid} s-${r.shape} d-${r.dress} i-${r.idea} fr-${r.frame} ${I.wide ? "wide" : ""} m-${s.motion} k-${s.trade}`} style={style} lang={l}>
      <style dangerouslySetInnerHTML={{ __html: paint(r, `.${uid}`, evening) }} />
      <section className="rhero" id="top">
        <Stage key={`w${redraw}`} rich={r} trade={s.trade} light={evening ? "night" : r.light} moving={s.motion === "lively"} gust={gust} id={`${uid}w`} className="onwide" onTap={tap} />
        <Stage key={`t${redraw}`} rich={r} trade={s.trade} light={evening ? "night" : r.light} tall moving={s.motion === "lively"} gust={gust} id={`${uid}t`} className="ontall" onTap={tap} />
        <header><a className="brand" href="#top">{/* eslint-disable-next-line @next/next/no-img-element */}{s.logo && <img src={pic(s.logo)} alt="" />}<span>{t(s.name) || "…"}</span></a>
          <nav aria-label={w("menu")}>{menu.map((q) => <a key={q} href={`#${q}`}>{label(q)}</a>)}</nav>
          {s.langs.length > 1 && <div className="langs" role="group" aria-label={w("lang")}>{s.langs.map((q) => <button key={q} type="button" lang={q} aria-pressed={q === l} onClick={() => setPicked(q)}>{q === "en" ? "EN" : LANG_NAMES[q]}</button>)}</div>}</header>
        <div className="words"><div>
          <h1 key={l} style={fit(t(s.tagline) || t(s.name))}>{(t(s.tagline) || t(s.name)).split(/\s+/).map((q, i) => <Fragment key={i}>{i > 0 && " "}<span style={{ "--i": i } as React.CSSProperties}>{q}</span></Fragment>)}</h1>
          {t(s.intro) && <p className="intro">{t(s.intro)}</p>}
          <div className="acts">{ways.slice(0, 2).map((q, i) => <a key={q.id} className={`b ${i ? "two" : ""}`} href={q.href} {...out(q.href)}>{q.text}</a>)}</div>
          {has.timings && <p className={`lamp ${open.open ? "on" : ""}`}><i />{openText(open, l)}</p>}
        </div></div>
        {s.motion !== "still" && <button type="button" className="hint" onClick={() => tap(document.body)}>{t(I.tap)}</button>}
      </section>
      {t(s.notice) && <p className="notice" role="note">{t(s.notice)}</p>}
      {parts.map((q, i) => { const g = q === "offers" ? "of" : G[(i + (r.seed % 2)) % G.length]; return <section key={q} id={q} className={`part p-${q} g-${g} ${(i + r.seed) % 2 ? "flip" : ""}`}><div className="in">{PART[q]()}</div></section>; })}
      <footer><Wire rich={r} className="top" /><div className="in"><p className="name">{t(s.name)}</p><div className="fine">{s.clinicReg && <p>{w("clinicReg")}: {s.clinicReg}</p>}{s.fssai && <p>{w("fssai")} {s.fssai}</p>}<p>{w("ai")}</p>
        {(s.links.instagram || s.links.facebook || s.links.youtube) && <p className="links">{(["instagram", "facebook", "youtube"] as const).map((q) => s.links[q] && <a key={q} href={s.links[q]} target="_blank" rel="noopener noreferrer">{{ instagram: "Instagram", facebook: "Facebook", youtube: "YouTube" }[q]}</a>)}</p>}
        <details id="privacy"><summary>{w("privacy")}</summary><p>{w("privacyText")}</p></details><p className="links"><a href="https://proveo.in" rel="noopener">{w("made")}</a><a href={`mailto:support@proveo.in?subject=${encodeURIComponent(`Report: ${slug}.proveo.in`)}`}>{w("report")}</a></p></div></div></footer>
      <div className="side" aria-hidden="true"><Wire rich={r} down len={900} /><Bit rich={r} i={0} size={58} /></div>
      {x.n > 0 && <div className="slipbar"><p><b>{rs(x.inr)}</b><span>{l === "en" ? `${x.n} picked` : l === "mr" ? `${x.n} निवडले` : `${x.n} चुने`}{x.mins ? `, ${lasts(x.mins, l)}` : ""}</span></p>{counter ? wa && <a className="b" href={orderText(s, l, bag, step)} target="_blank" rel="noopener noreferrer">{w("sendOrder")}</a> : ask && <a className="b" href="#ask">{w("ask")}</a>}</div>}
      <div className="dock">{[...ways].reverse().map((q, i, all) => <a key={q.id} className={i === all.length - 1 ? "main" : ""} href={q.href} {...out(q.href)}>{q.short}</a>)}</div>
      {big >= 0 && s.photos[big] && <Look src={pic(s.photos[big].file)} text={t(s.photos[big].caption)} close={w("close")} done={() => setBig(-1)} />}
    </div>);
}
const cssOf = (v: Record<string, string>) => Object.fromEntries(Object.entries(v).map(([k, c]) => [`--${k}`, c])) as React.CSSProperties;

function Look({ src, text, close, done }: { src: string; text: string; close: string; done: () => void }) {
  const d = useRef<HTMLDialogElement>(null);
  useEffect(() => { d.current?.showModal(); }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <dialog ref={d} className="look" onClose={done} onClick={(e) => { if (e.target === d.current) d.current?.close(); }}><img src={src} alt={text} /><p>{text}<button type="button" className="b" onClick={() => d.current?.close()}>{close}</button></p></dialog>;
}
type Base = { s: Site; l: Lang; r: Rich; head: React.ReactNode };
const tr = (l: Lang) => (x?: Tri) => (x ? x[l] || x.en || x.mr || x.hi : "");
/** The order as text, with the chosen size. Nothing of it reaches Proveo. */
export function orderText(s: Site, l: Lang, bag: Bag, step: number) {
  const x = sum(s, bag, step), t = tr(l), w = (k: Word) => say(k, l, s.trade), size = s.sizes.steps[step];
  return `https://wa.me/${s.whatsapp.replace("+", "")}?text=${encodeURIComponent([w("orderHello"), ...x.items.map((r) => `${bag[r.id]} × ${t(r.name)}${r.at && size ? ` (${t(size)})` : ""}`), ...(x.inr ? ["", `${w("total")}: ${x.from ? `${w("about")} ` : ""}${rs(x.inr)}`] : [])].join("\n"))}`;
}
const Price = ({ r, step, l, w }: { r: Rate; step: number; l: Lang; w: (k: Word) => string }) => { const n = priceAt(r, step); return <strong>{n === null ? <small>{w("onAsk")}</small> : <>{n > 0 && r.from && l === "en" && <small>{w("from")} </small>}{n === 0 ? w("free") : rs(n)}{n > 0 && r.from && l !== "en" && <small> {w("from")}</small>}</>}</strong>; };
const Mark = ({ m, w }: { m: NonNullable<Rate["mark"]>; w: (k: Word) => string }) => <span className={`veg ${m}`}><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="17" fill="#fff" stroke="currentColor" strokeWidth="2.6" />{m === "veg" ? <circle cx="10" cy="10" r="4.6" fill="currentColor" /> : <path d="M10 5l5.4 9.6H4.6z" fill="currentColor" />}</svg><em className="sr">{w(m)}</em></span>;

/** The list of prices beside a drawing that grows: with the size a visitor sets, or with what they add. */
function Prices({ s, l, r, bag, setBag, step, setStep, base, draft, pic, head }: Base & { bag: Bag; setBag: (b: Bag) => void; step: number; setStep: (n: number) => void; base: string; draft?: boolean; pic: (f: string) => string }) {
  const w = (k: Word) => say(k, l, s.trade), rw = (k: RWord) => rsay(k, l), t = tr(l), shows = TRADE[s.trade].shows, pickable = shows === "counter" ? Boolean(s.whatsapp) : shows === "menu" && s.ask, scale = s.sizes.steps.length > 1 && s.rates.some((q) => q.at), x = sum(s, bag, step);
  const [q, setQ] = useState(""), [veg, setVeg] = useState(false), [tab, setTab] = useState(""), mixed = s.trade === "food" && s.rates.some((y) => y.mark === "veg") && s.rates.some((y) => y.mark && y.mark !== "veg");
  const groups = useMemo(() => { const g: { key: string; name?: Tri; items: Rate[] }[] = []; for (const y of s.rates) { const k = y.group?.en || y.group?.mr || y.group?.hi || "", at = g.find((z) => z.key === k); if (at) at.items.push(y); else g.push({ key: k, name: y.group, items: [y] }); } return g; }, [s.rates]);
  const named = groups.filter((g) => g.key).length > 1, few = s.rates.length <= 9, shown = groups.filter((g) => few || !named || !tab || g.key === tab).map((g) => ({ ...g, items: g.items.filter((y) => (!veg || y.mark === "veg") && (!q.trim() || s.langs.some((z) => y.name[z].toLowerCase().includes(q.trim().toLowerCase())))) })).filter((g) => g.items.length);
  const put = (id: string, n: number) => { const b = { ...bag }; if (n > 0) b[id] = Math.min(n, shows === "counter" ? 20 : 1); else delete b[id]; setBag(b); }, g = scale ? step / (s.sizes.steps.length - 1) : pickable ? Math.min(1, x.n / 6) : 0.75, others = s.trade === "clinic" ? s.langs.filter((y) => y !== l) : [], pics = useMemo(() => spotsFor(s.rates.map((y) => ({ id: y.id, text: y.name.en, group: y.group?.en })), s.trade), [s.rates, s.trade]);
  return (<div className={`prices ${pickable ? "" : "plain"} ${pics ? "pics" : ""}`}>
    <div className={`art ${["house", "shutter", "pour"].includes(r.idea) ? "low" : ""}`} style={{ "--t": scale || pickable ? g : 0.75 } as React.CSSProperties}>{scale || pickable ? <Grow rich={r} t={Math.round(g * 24) / 24} /> : <Growing rich={r} t={0.75} />}</div>
    <div className="top">{head}
      {scale && <div className="scale"><label htmlFor="sz">{t(s.sizes.ask)}</label><output htmlFor="sz">{t(s.sizes.steps[step])}</output><input id="sz" type="range" min={0} max={s.sizes.steps.length - 1} step={1} value={step} aria-valuetext={t(s.sizes.steps[step])} onChange={(e) => setStep(+e.target.value)} /><div className="ends" aria-hidden="true">{s.sizes.steps.map((y, i) => <button key={i} type="button" tabIndex={-1} className={i === step ? "on" : ""} onClick={() => setStep(i)}>{t(y)}</button>)}</div></div>}
      {((named && !few) || mixed || s.rates.length > 14) && <div className="tools">{named && !few && <div className="tabs" role="group" aria-label={w("rates")}><button type="button" aria-pressed={!tab} onClick={() => setTab("")}>{w("everything")}</button>{groups.filter((y) => y.key).map((y) => <button key={y.key} type="button" aria-pressed={tab === y.key} onClick={() => setTab(y.key)}>{t(y.name)}</button>)}</div>}{mixed && <label className="tick"><input type="checkbox" checked={veg} onChange={(e) => setVeg(e.target.checked)} /><span>{w("onlyVeg")}</span></label>}{s.rates.length > 14 && <label className="search"><span className="sr">{w("search")}</span><input type="search" value={q} placeholder={w("search")} onChange={(e) => setQ(e.target.value)} /></label>}</div>}</div>
    <div className="list">{shown.map((y) => <div key={y.key}>{y.name && <h3>{t(y.name)}</h3>}<ul>{y.items.map((z, i) => { const n = bag[z.id] || 0, name = t(z.name), what = <span className="what"><b>{z.mark && <Mark m={z.mark} w={w} />}{name}</b>{others.map((o) => z.name[o] && <span key={o} lang={o} className="also">{z.name[o]}</span>)}{(t(z.line) || z.mins) && <small>{[t(z.line), z.mins && lasts(z.mins, l)].filter(Boolean).join(", ")}</small>}</span>;
      return <li key={z.id} className={z.out ? "gone" : n ? "in1" : ""}>{pickable && shows === "menu" ? <label><input type="checkbox" checked={n > 0} disabled={z.out} onChange={() => put(z.id, n ? 0 : 1)} />{pics ? <Spot id={pics[z.id]} size={54} /> : <span className="bead"><Bit rich={r} i={i} size={34} /></span>}{what}{z.out ? <strong><small>{w("out")}</small></strong> : <Price r={z} step={step} l={l} w={w} />}</label>
        : <div className="row">{z.photo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={pic(z.photo)} alt="" loading="lazy" /> : pics ? <Spot id={pics[z.id]} size={shows === "counter" ? 72 : 54} /> : null}{what}{z.out ? <strong><small>{w("out")}</small></strong> : <Price r={z} step={step} l={l} w={w} />}{pickable && !z.out && <span className="stepper">{n > 0 && <><button type="button" aria-label={`${w("less1")}: ${name}`} onClick={() => put(z.id, n - 1)}>−</button><b aria-live="polite">{n}</b></>}<button type="button" className={n ? "" : "add"} aria-label={`${n ? w("more1") : w("add")}: ${name}`} onClick={() => put(z.id, n + 1)}>{n ? "+" : w("add")}</button></span>}</div>}</li>; })}</ul></div>)}{!shown.length && <p>{w("none")}</p>}
      <p className="small foot">{s.trade === "clinic" && <span>{w("bill")} </span>}{s.ratesOn && <span>{w("asOn")} {dateText(s.ratesOn, l)}. </span>}{!draft && <a href={`${base}/rates`}>{w("print")}</a>}</p></div>
    {pickable && <aside className="slip" aria-live="polite"><h3>{rw("yours")}</h3>{x.n ? <><ul>{x.items.map((y) => { const p = priceAt(y, step); return <li key={y.id}><span>{shows === "counter" && `${bag[y.id]} × `}{t(y.name)}</span><b>{p === null ? w("onAsk") : rs(p * bag[y.id])}</b></li>; })}</ul>
      <p className="tot"><span>{x.from ? w("fromTotal") : w("total")}{x.mins ? <small>{lasts(x.mins, l)}</small> : null}{scale && <small>{rw("size")}: {t(s.sizes.steps[step])}</small>}</span><b>{rs(x.inr)}</b></p>{shows === "counter" ? <a className="b" href={orderText(s, l, bag, step)} target="_blank" rel="noopener noreferrer">{w("sendOrder")}</a> : <a className="b" href="#ask">{w("ask")}</a>}{shows === "counter" && <p className="small">{w("orderNote")}</p>}<button type="button" className="plainb" onClick={() => setBag({})}>{w("clear")}</button></> : <p>{rw("start")}</p>}</aside>}
  </div>);
}

/** The house whose rooms can be tapped. */
function Home({ r, at, label, tap }: { r: Rich; at: string; label: string; tap: (room: string | null | undefined) => void }) {
  const { html, hold } = useArt(ROOMS, `rooms ${r.cast} ${r.seed} ${at}`, (x) => x.house(r.cast, r.seed, at));
  return <svg ref={hold} className="home" viewBox="-20 -10 600 462" role="img" aria-label={label} onClick={(e) => tap((e.target as Element).closest("[data-room]")?.getAttribute("data-room"))} suppressHydrationWarning dangerouslySetInnerHTML={html} />;
}
/** One question that leads to what fits. In the house, the rooms themselves are the answers. */
function Finder({ s, l, r, way, choose, bag, step, put, setBatch, head }: Base & { way: string; choose: (id: string) => void; bag: Bag; step: number; put: (ids: string[]) => void; setBatch: (id: string) => void }) {
  const w = (k: Word) => say(k, l, s.trade), rw = (k: RWord) => rsay(k, l), t = tr(l), at = s.finder.ways.find((q) => q.id === way), rooms = r.idea === "house" && s.finder.ways.filter((q) => q.room).length > 1, T = TRADE[s.trade];
  const rates = at ? s.rates.filter((q) => at.picks.includes(q.id) && !q.out) : [], jobs = at ? s.services.filter((q) => at.picks.includes(q.id)) : [], batches = at ? s.batches.filter((q) => at.picks.includes(q.id)) : [], canPut = rates.length > 0 && (T.shows === "counter" ? Boolean(s.whatsapp) : T.shows === "menu" && s.ask), all = rates.length > 0 && rates.every((q) => bag[q.id]);
  const pics = useMemo(() => { const named = (id: string) => s.rates.find((q) => q.id === id)?.name.en ?? s.services.find((q) => q.id === id)?.title.en ?? s.batches.find((q) => q.id === id)?.name.en ?? ""; const l = s.finder.ways.map((q) => spotOf(q.text.en, s.trade) ?? q.picks.map((x) => spotOf(named(x), s.trade)).find(Boolean) ?? null); return l.every(Boolean) && new Set(l).size > l.length / 2 ? (l as SpotId[]) : null; }, [s]);
  return (<div className={`finder ${rooms ? "rooms" : ""}`}>{head}
    {rooms && <Home {...{ r, at: at?.room ?? "", label: rw("tapRoom"), tap: (k) => { const hit = s.finder.ways.find((q) => q.room === k); if (hit) choose(hit.id); } }} />}
    <div className="ways" role="group" aria-label={t(s.finder.ask)}>{s.finder.ways.map((q, i) => <button key={q.id} type="button" aria-pressed={q.id === way} onClick={() => choose(q.id === way ? "" : q.id)}>{pics ? <Spot id={pics[i]} size={56} /> : <Bit rich={r} i={i} size={48} />}<span>{t(q.text)}</span></button>)}</div>
    <div className={`answer ${at ? "on" : ""}`} aria-live="polite">{!at && !rooms && <Grow rich={r} t={0.62} />}{at && <div key={at.id}><h3>{t(at.text)}</h3>{t(at.note) && <p>{t(at.note)}</p>}
      {(rates.length > 0 || jobs.length > 0) && <ul>{jobs.map((q) => <li key={q.id}><span><b>{t(q.title)}</b><small>{t(q.line)}</small></span></li>)}{rates.map((q) => <li key={q.id}><span><b>{t(q.name)}</b>{q.mins ? <small>{lasts(q.mins, l)}</small> : null}</span><Price r={q} step={step} l={l} w={w} /></li>)}</ul>}
      {batches.length > 0 && <ul>{batches.map((q) => <li key={q.id}><span><b>{t(q.name)}</b><small>{q.days.map((d) => dayName(d, l, true)).join(", ")}, {clockText(q.from, l)}</small></span><a className="b mini" href="#batches" onClick={() => setBatch(q.id)}>{rw("seeBatch")}</a></li>)}</ul>}
      {canPut ? <button type="button" className="b" disabled={all} onClick={() => put(rates.map((q) => q.id))}>{all ? rw("onList") : rw(T.shows === "counter" ? "putBag" : "putAll")}</button> : batches.length ? null : s.ask && T.asks ? <a className="b" href="#ask">{w("ask")}</a> : s.phone ? <a className="b" href={`tel:${s.phone}`}>{w("call")}</a> : null}</div>}</div>
  </div>);
}

/** Counts back from a day the visitor picks. A step that falls on the weekly off moves to the day before. */
function Planner({ s, l, r, now, wa, draft, head }: Base & { now: number; wa: string; draft?: boolean }) {
  const rw = (k: RWord) => rsay(k, l), t = tr(l), today = india(now).iso, far = Math.max(...s.plan.steps.map((q) => q.before)), day = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const [iso, setIso] = useState(""), target = iso && iso >= today ? iso : day(today, far + 9), shut = (d: string) => s.hours.some((h) => h.length) && !s.hours[new Date(`${d}T00:00:00Z`).getUTCDay()].length;
  const rows = s.plan.steps.map((q) => { let d = day(target, -q.before), moved = false; if (q.before > 0) for (let i = 0; i < 6 && shut(d); i++) { d = day(d, -1); moved = true; } return { ...q, d, moved, late: d < today }; });
  const pics = spotsFor(s.plan.steps.map((q) => ({ id: q.id, text: q.text.en })), s.trade);
  const text = `${wa}?text=${encodeURIComponent([`${rw("planHello")} ${dateText(target, l)}.`, ...rows.map((q) => `${q.late ? rw("asap") : dateText(q.d, l, { day: "numeric", month: "short" })}: ${t(q.text)}`)].join("\n"))}`;
  return (<div className="planner"><div className="ptop">{head}<label className="when"><span>{t(s.plan.what)}</span><input type="date" min={today} value={target} onChange={(e) => setIso(e.target.value)} /><small>{rw("planNote")}</small></label></div>
    <div className="hung"><Wire rich={r} className="over" /><ol style={{ "--n": rows.length } as React.CSSProperties}>{rows.map((q, i) => <li key={q.id} className={q.late ? "late" : ""}>{pics ? <Spot id={pics[q.id]} size={84} /> : <Bit rich={r} i={i} size={70} />}<time dateTime={q.d}>{q.late ? rw("asap") : q.before === 0 ? rw("onDay") : dateText(q.d, l, { weekday: "short", day: "numeric", month: "short" })}</time><p>{t(q.text)}</p>{q.moved && !q.late && <small>{rw("dayBy")}</small>}</li>)}</ol></div>
    {wa && (draft ? <span className="b off">{rw("planSend")}</span> : <a className="b" href={text} target="_blank" rel="noopener noreferrer">{rw("planSend")}</a>)}</div>);
}

const PER: Record<Batch["per"], Word> = { month: "perMonth", course: "perCourse", class: "perClass", year: "perYear" };
type Part = "morning" | "afternoon" | "evening";
const partOf = (b: Batch): Part => { const m = minutes(b.from || "09:00"); return m < 720 ? "morning" : m < 1020 ? "afternoon" : "evening"; };
/** The week as a sky: morning, afternoon and evening down, days across. Say when you're free and the rest steps back. */
function Timetable({ s, l, r, now, picked, pick, head, children }: Base & { now: number; picked: string; pick: (id: string) => void; children?: React.ReactNode }) {
  const w = (k: Word) => say(k, l, s.trade), rw = (k: RWord) => rsay(k, l), t = tr(l), used = [1, 2, 3, 4, 5, 6, 0].filter((d) => s.batches.some((b) => b.days.includes(d))), bands = (["morning", "afternoon", "evening"] as const).filter((p) => s.batches.some((b) => partOf(b) === p)), today = india(now).day;
  const [free, setFree] = useState<Part[]>([]), [day, setDay] = useState(-1), fits = (b: Batch) => (!free.length || free.includes(partOf(b))) && (day < 0 || b.days.includes(day)), n = s.batches.filter((b) => fits(b) && !b.full).length, b = s.batches.find((q) => q.id === picked) ?? s.batches[0], asked = free.length > 0 || day >= 0, light = { morning: "dawn", afternoon: "day", evening: "dusk" } as const;
  if (!b) return null;
  const to = { en: "to", mr: "ते", hi: "से" }[l];
  return (<div className="table">{head}
    {(bands.length > 1 || used.length > 2) && <div className="free"><span id="fr">{rw("free")}</span><div className="tabs" role="group" aria-labelledby="fr"><button type="button" aria-pressed={!asked} onClick={() => { setFree([]); setDay(-1); }}>{rw("anyDay")}</button>{bands.length > 1 && bands.map((p) => <button key={p} type="button" aria-pressed={free.includes(p)} onClick={() => setFree(free.includes(p) ? free.filter((q) => q !== p) : [...free, p])}>{rw(p)}</button>)}{used.map((d) => <button key={d} type="button" className="d" aria-pressed={d === day} onClick={() => setDay(d === day ? -1 : d)}>{dayName(d, l, true)}</button>)}</div>{asked && <output>{n ? `${n} ${rw(n === 1 ? "fit1" : "fits")}` : rw("fit0")}</output>}</div>}
    <div className="week" style={{ "--d": used.length } as React.CSSProperties}><div className="days" aria-hidden="true"><i />{used.map((d) => <b key={d} className={d === today ? "now" : ""}>{dayName(d, l, used.length > 5)}</b>)}</div>
      {bands.map((p) => <div key={p} className={`band ${p}`} style={cssOf(skyVars(r, light[p]))}><span>{rw(p)}</span>{used.map((d) => <div key={d}>{s.batches.filter((q) => partOf(q) === p && q.days.includes(d)).sort((q, y) => q.from.localeCompare(y.from)).map((q) => <button key={q.id} type="button" className={`${q.id === b.id ? "on" : ""} ${fits(q) && (day < 0 || d === day) ? "" : "dim"} ${q.full ? "full" : ""}`} aria-pressed={q.id === b.id} onClick={() => pick(q.id)}><Bit rich={r} i={s.batches.indexOf(q)} size={44} /><small>{clockText(q.from, l)}</small><b>{t(q.name)}</b></button>)}</div>)}</div>)}</div>
    <ul className="rows">{s.batches.map((q, i) => <li key={q.id}><button type="button" className={`${q.id === b.id ? "on" : ""} ${fits(q) ? "" : "dim"}`} aria-pressed={q.id === b.id} onClick={() => pick(q.id)}><Bit rich={r} i={i} size={44} /><span><b>{t(q.name)}</b><small>{q.days.length === 7 ? w("allWeek") : [...q.days].sort((y, z) => (y || 7) - (z || 7)).map((d) => dayName(d, l, true)).join(", ")}, {clockText(q.from || "00:00", l)}</small></span></button></li>)}</ul>
    <div className="two bt"><div className="card" key={b.id} aria-live="polite"><Bit rich={r} i={s.batches.indexOf(b)} size={96} /><h3>{t(b.name)}</h3>{t(b.who) && <p>{t(b.who)}</p>}<p className="big2">{b.days.length === 7 ? w("allWeek") : [...b.days].sort((y, z) => (y || 7) - (z || 7)).map((d) => dayName(d, l)).join(", ")}</p><p>{clockText(b.from || "00:00", l)} {to} {clockText(b.to || "00:00", l)}</p><p className="fee">{b.fee === null ? w("onAsk") : <><b>{rs(b.fee)}</b> {w(PER[b.per])}</>}</p>{b.full ? <p className="small">{w("fullNow")}</p> : meets(b, now, 1)[0] && <p className="small">{dateText(meets(b, now, 1)[0].iso, l, { weekday: "long", day: "numeric", month: "long" })}</p>}</div>{children}</div></div>);
}

/** Each day as a strip of sky from early morning to night. The hours you're open are the ones lit. */
function Week({ s, l, day, min }: { s: Site; l: Lang; day: number; min: number }) {
  const lo = 360, hi = 1380, at = (m: number) => `${Math.min(100, Math.max(0, ((m - lo) / (hi - lo)) * 100)).toFixed(2)}%`;
  return (<ol className="strips">{[1, 2, 3, 4, 5, 6, 0].map((d) => <li key={d} className={`${d === day ? "now" : ""} ${s.hours[d].length ? "" : "shut"}`} aria-current={d === day ? "date" : undefined}><b>{dayName(d, l)}</b><i aria-hidden="true">{s.hours[d].map((q) => { const a = parseFloat(at(minutes(q[0]))), z = parseFloat(at(minutes(q[1]))); return <u key={q[0]} style={{ left: `${a}%`, width: `${(z - a).toFixed(2)}%`, backgroundSize: `${(10000 / Math.max(1, z - a)).toFixed(0)}% 100%`, backgroundPosition: `${(z - a < 100 ? (a / (100 - (z - a))) * 100 : 0).toFixed(1)}% 0` }} />; })}{d === day && min > lo && min < hi && <em style={{ left: at(min) }} />}</i><span>{s.hours[d].length ? s.hours[d].map((q) => <span key={q[0]}>{slotText(q, l)}</span>) : say("closed", l)}</span></li>)}</ol>);
}

/** The chosen hour, drawn: the same scene, in the light it will have when the visitor walks in. */
function Hour({ rich, site: s, l, iso, time, mins, uid }: { rich: Rich; site: Site; l: Lang; iso: string; time: string; mins: number; uid: string }) {
  const m = minutes(time), light = lightAt(m), end = m + mins;
  return (<div className="hour" style={cssOf(skyVars(rich, light))}><Stage rich={rich} trade={s.trade} light={light} id={`${uid}h${light}`} /><p aria-live="polite">{dateText(iso, l, { weekday: "long", day: "numeric", month: "long" })}<b>{clockText(time, l)}</b>{mins > 0 && end < 1440 && <span>{rsay("out", l)} {clockText(`${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`, l)}</span>}</p></div>);
}
