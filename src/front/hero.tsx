"use client";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { richVars } from "@/components/mini";
import { Stage } from "@/components/rich-stage";
import { slugify } from "@/lib/rules";
import { TRADES, type Lang, type TradeId } from "@/lib/types";
import { ASK, CALL, SiteCard, wide, type FrontSample } from "./card";
import { IDEAS } from "@/rich/ideas";
import { Raw } from "./raw";

export const SHORT: Record<TradeId, string> = { clinic: "Clinic", salon: "Salon", classes: "Classes", food: "Cafe", gym: "Gym or yoga", shop: "Shop", home: "Repairs", other: "Other" };
const NEXT: Record<Lang, Lang> = { en: "mr", mr: "hi", hi: "en" };
const STAGE = '<svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path class="lq-back"/><path class="lq-front"/></svg>';
const EDGE = '<svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg>';
const Line = ({ d, children }: { d: number; children: React.ReactNode }) => <span className="line"><span style={{ "--d": `${d}ms` } as CSSProperties}>{children}</span></span>;
const late = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/** The opening screen. A sample site stands on the green panel, and opens out to fill the screen as you scroll (motion.js does that part).
 *  Until someone touches it, it goes through the three languages and then on to the next kind of business. */
export function Hero({ samples, start, root, open, price }: { samples: Record<TradeId, FrontSample>; start: TradeId; root: string; /** False while Proveo takes only names. */ open: boolean; price: string }) {
  const [at, setAt] = useState<{ trade: TradeId; lang: Lang }>({ trade: start, lang: "en" }), [name, setName] = useState(""), [held, setHeld] = useState(false), [phase, setPhase] = useState("closed"), [ready, setReady] = useState(false), [tall, setTall] = useState(false);
  const { trade, lang } = at, box = useRef<HTMLDivElement>(null), s = samples[trade], own = name.trim(), called = own || s.name[lang], plate = `${slugify(name) || slugify(s.name.en)}.${root}`;
  useEffect(() => {
    const el = box.current!, on = () => setPhase(el.dataset.xp || "closed"), shape = () => setTall(innerWidth < innerHeight * 0.9);
    // The big drawing isn't in the page the server sends: it comes once the screen is up.
    const t = setTimeout(() => setReady(true), 900); on(); shape();
    el.addEventListener("xp", on); addEventListener("resize", shape);
    return () => { clearTimeout(t); el.removeEventListener("xp", on); removeEventListener("resize", shape); };
  }, []);
  useEffect(() => {
    if (held || phase !== "closed" || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden) setAt((x) => ({ lang: NEXT[x.lang], trade: x.lang === "hi" ? TRADES[(TRADES.indexOf(x.trade) + 1) % TRADES.length] : x.trade })); }, 3400);
    return () => clearInterval(t);
  }, [held, phase]);
  const hold = () => setHeld(true);
  const pick = (t: TradeId) => { hold(); setAt({ trade: t, lang: "en" }); };
  const query = new URLSearchParams({ trade, ...(own ? { name: own } : {}) }), go = (e: FormEvent) => { e.preventDefault(); location.assign(`/${open ? "register" : "interest"}?${query}`); };
  return (
    <div className="expand" data-expand ref={box}><section className="lstage" data-side="right" data-holo-zone aria-label="Introduction">
      <Raw html={STAGE} />
      <div className="st-art" style={{ "--lx": "0%" } as CSSProperties}><div className="aura aura-a" aria-hidden="true" /><div className="grid-bg" aria-hidden="true" /><div className="st-art-in">
        <span className="kicker fade" style={late(0)}><span className="dot" aria-hidden="true" />Websites for small businesses</span>
        <h1 className="hero-title"><Line d={120}>The part of</Line> <Line d={230}>your business</Line> <Line d={340}>people <em className="it">see first.</em></Line></h1>
        <p className="hero-lead fade" style={late(520)}>A website in <b>English, Marathi and Hindi</b>, with a drawing made for your kind of business. Build it yourself with AI, or have us build it.</p>
        <form className="board fade" style={late(640)} onSubmit={go}>
          <label htmlFor="board">What does your board say?</label>
          <div className="board-in"><input id="board" value={name} maxLength={40} autoComplete="organization" placeholder="Your shop, clinic or class" onFocus={hold} onChange={(e) => setName(e.target.value)} /><button className="btn btn-primary">{open ? "Build it" : "Tell me when it opens"}<span className="arrow" aria-hidden="true">→</span></button></div>
          <p>{open ? price : "Building opens soon. Leave your name and you hear from us that day."} <a href="/enquire">Or have us build it</a></p>
        </form>
        <dl className="stats fade" style={late(820)}>{[["3", "languages on every site"], ["2", "working days for a person to check it"], ["14", "free days, once your site goes live"], ["8", "kinds of business, each with its own tools"]].map(([n, t]) => <div key={n}><dt className="sr">{n} {t}</dt><dd aria-hidden="true"><b>{n}</b><span>{t}</span></dd></div>)}</dl>
      </div></div>
      <div className="st-panel" style={{ "--lx": "117.39%" } as CSSProperties}>
        <Raw html={EDGE} />
        <div className="xp-back" aria-hidden="true" />
        <div className={`xp-scene ${tall ? "tall" : ""} ${wide(s.rich) && !tall ? "wide" : ""}`} aria-hidden="true" style={richVars(s.rich) as CSSProperties}>
          <div className="xp-far">{ready && <Stage rich={s.rich} trade={trade} tall={tall} moving={phase === "open"} id="xp" />}</div>
          <div className="xp-nav"><span className="xp-brand" lang={lang}>{called}</span><span className="xp-links"><span>EN</span><span>मराठी</span><span>हिंदी</span></span></div>
          <div className="xp-copy" lang={lang}><p className="xp-h">{s.line[lang]}</p><p className="xp-t">{s.intro[lang]}</p><p className="xp-b"><span>{ASK[trade][lang]}</span><span>{CALL[lang]}</span></p></div>
        </div>
        <p className="xp-cap"><span>A sample. The business is made up.</span><a href={`/design/${trade}/${s.id}`}>See the whole site <span className="arrow" aria-hidden="true">→</span></a></p>
        <div className="st-panel-in"><div className="holo-wrap fade" style={late(450)} onPointerDown={hold}>
          <div className="float"><div className="holo" data-holo><SiteCard s={s} id="hero" name={called} lang={lang} onLang={(l) => { hold(); setAt({ trade, lang: l }); }} plate={plate} note={own ? "Sample words and prices" : "Sample site"} moving={phase === "closed"} /></div></div>
          <fieldset className="live-wrap kindpick"><legend>What do you run?</legend>{TRADES.map((t) => <label key={t}><input type="radio" name="heroKind" checked={t === trade} onChange={() => pick(t)} /><span><svg viewBox="-22 -22 44 44" aria-hidden="true" style={richVars(samples[t].rich) as CSSProperties} dangerouslySetInnerHTML={{ __html: IDEAS[samples[t].rich.idea].mark(1, samples[t].rich.cast) }} />{SHORT[t]}</span></label>)}</fieldset>
        </div><p className="panel-note xp-note fade" style={late(1000)}>Pick yours<span className="xp-only">, then scroll to open it</span></p></div>
      </div>
    </section></div>);
}
