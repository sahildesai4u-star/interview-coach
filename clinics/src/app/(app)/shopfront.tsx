"use client";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Front } from "@/components/front";
import { Icon } from "@/components/icons";
import { Mini } from "@/components/mini";
import { Scene } from "@/components/scenes";
import { FRONT } from "@/lib/front-words";
import { slugify, slugProblem } from "@/lib/rules";
import { TRADE } from "@/lib/trades";
import { TRADES, type IconId, type TradeId, type WorldId } from "@/lib/types";
import { vars } from "@/lib/worlds";
import { WorldsRow } from "./worlds-row";

const STALL: Record<TradeId, { short: string; icon: IconId; world: WorldId }> = {
  clinic: { short: "Clinic", icon: "stethoscope", world: "neem" }, salon: { short: "Salon", icon: "scissors", world: "aaina" }, classes: { short: "Classes", icon: "sums", world: "phala" }, food: { short: "Cafe or bakery", icon: "cup", world: "chai" },
  gym: { short: "Gym or yoga", icon: "pose", world: "surya" }, shop: { short: "Shop", icon: "bag", world: "saree" }, home: { short: "Home services", icon: "wrench", world: "toolbox" }, other: { short: "Something else", icon: "star", world: "bazaar" },
};
const HINT: Record<TradeId, string> = { clinic: "Search the rate list, or pick a day.", salon: "Tick a haircut and a facial. The time adds up.", classes: "Tap a batch to see every day it meets.", food: "Add two chais and look at the basket.", gym: "Tap a class to see its days and fee.", shop: "Put a saree in the bag.", home: "Tick a service, then pick your area.", other: "Ask for a day and a time." };

/** The street: pick your kind of business and its shutter goes up. The rest of the page then speaks to that kind. */
export function Shopfront({ root, h1, start, fixed, open }: { root: string; h1: string; start: TradeId; fixed?: boolean; /** False while Proveo takes only names. */ open: boolean }) {
  const [trade, setTrade] = useState<TradeId>(start), [name, setName] = useState(""), [k, setK] = useState(0), [up, setUp] = useState(0.06), [plate, setPlate] = useState<{ slug: string; free?: boolean } | null>(null);
  const router = useRouter(), timer = useRef<ReturnType<typeof setTimeout>>(undefined), T = TRADE[trade], kind = T.kinds[k] ?? T.kinds[0], slug = slugify(name), W = FRONT[trade];
  useEffect(() => { const t = setTimeout(() => setUp(1), 500); return () => clearTimeout(t); }, []);
  useEffect(() => {
    clearTimeout(timer.current);
    if (!name.trim()) return setPlate(null);
    setPlate({ slug });
    if (slugProblem(slug)) return;
    timer.current = setTimeout(async () => { const r = await fetch(`/api/slug?s=${encodeURIComponent(slug)}`).then((x) => x.json()).catch(() => null); setPlate((p) => (p?.slug === slug ? { slug, free: r?.free } : p)); }, 500);
  }, [name, slug]);
  // The shutter comes down on the old shop and goes up on the new one.
  const pick = (t: TradeId) => { if (t === trade) return; setUp(0.06); setTimeout(() => { setTrade(t); setK(0); setUp(1); }, matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 420); };
  const go = (e: FormEvent) => { e.preventDefault(); router.push(`/${open ? "register" : "interest"}?${new URLSearchParams({ trade, ...(name.trim() ? { name: name.trim() } : {}), kind: kind.label })}`); };
  return (<>
    {!fixed && <section className="gali" aria-label="Pick your kind of business"><p id="runs">What do you run?</p><div className="stalls" role="radiogroup" aria-labelledby="runs">{TRADES.map((t) => { const s = STALL[t]; return (
      <label key={t} className="stall" style={vars(s.world, 0) as CSSProperties}><input type="radio" name="trade" checked={t === trade} onChange={() => pick(t)} /><span className="aw" /><span className="hole"><Scene world={s.world} /><span className="sh" /></span><b><Icon id={s.icon} />{s.short}</b></label>); })}</div></section>}
    <section className={`hero ${fixed ? "" : "under"}`}>
      <div className="say">
        <h1>{h1}</h1>
        <p>Pick what you run and type the name. AI builds the site from your prices and timings, in English, Marathi and Hindi. A person checks it, and your 14 free days start only when you turn it on.</p>
        <form onSubmit={go}>
          <label htmlFor="cname">What does your board say?</label>
          <div className="join"><input id="cname" value={name} maxLength={40} autoComplete="organization" onChange={(e) => setName(e.target.value)} /><button className="btn">{open ? "Start building" : "Tell me when it opens"}</button></div>
          {T.kinds.length > 1 && <fieldset className="kinds"><legend>What kind of {T.one}?</legend>{T.kinds.map((x, i) => <label key={x.label}><input type="radio" name="kind" checked={i === k} onChange={() => setK(i)} /><span>{x.short}</span></label>)}</fieldset>}
        </form>
        {open ? <p className="ways">Not ready to build? <a href={`/interest?trade=${trade}`}>Leave your name</a>, and we’ll write when you are.</p> : <p className="ways">Building opens soon. Leave your name and you hear from us on that day.</p>}
      </div>
      <Front name={name.trim() || `Your ${T.one}`} kind={kind.label} up={up} plate={`${plate?.slug || `your-${T.one}`}.${root}`} plateNote={plate?.free ? "is free to take" : plate?.free === false ? "is taken, you can pick another" : undefined}><Mini world={kind.world} line={kind.line} /></Front>
    </section>

    <section className="band white does"><div className="in">
      <div><h2>{W.path === "clinics" ? "Made for a clinic’s front desk" : trade === "other" ? "Plain, and good at it" : `Made for ${{ salon: "a salon’s day", classes: "a class’s week", food: "a kitchen counter", gym: "a studio’s week", shop: "a shop’s shelf", home: "the next job on your list" }[trade as "salon"]}`}</h2>
        <dl>{W.does.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></div>
      <figure><div className="device"><iframe key={trade} title={`A sample site for ${T.label}, with made-up details`} src={`/design/${trade}/${T.worlds[0]}`} loading="lazy" /></div><figcaption><b>This one works.</b> {HINT[trade]} The details are made up.</figcaption></figure>
    </div></section>

    <section className="band blue" id="designs"><div className="in">
      <h2>{trade === "clinic" ? "Twelve designs, drawn for clinics here" : trade === "other" ? "Twelve designs that suit most things" : `Six designs for ${{ salon: "salons", classes: "classes", food: "kitchens", gym: "gyms and studios", shop: "shops", home: "home services" }[trade as "salon"]}`}</h2><p className="lead">AI picks the one that suits you, and you can change it with a tap. Each one moves, and has a day and an evening. Colours, lettering, photos and the order of the page are yours to choose too.</p>
      <WorldsRow trade={trade} />
    </div></section>

    <section className="band"><div className="in leave">
      <div><h2>{W.rules.h}</h2><p>{W.rules.p}</p></div>
      <dl>{W.rules.list.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    </div></section>
  </>);
}
