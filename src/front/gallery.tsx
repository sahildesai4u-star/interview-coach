"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useDrawn } from "@/components/art";
import { Stage } from "@/components/rich-stage";
import { richVars } from "@/components/rich-vars";
import { TRADE } from "@/lib/trades";
import { TRADES, type TradeId } from "@/lib/types";
import type { SampleCard } from "@/lib/sample-of";
import { ASK } from "./ask";
import { wide } from "./card";
import { SHORT } from "./hero";

const HINT: Record<TradeId, string> = { clinic: "Search the rate list, or pick a day.", salon: "Tick a haircut and a facial. The time and the price add up.", classes: "Tap a batch to see every day it meets.", food: "Add two chais and look at the basket.", gym: "Tap a class to see its days and fee.", shop: "Put a saree in the bag.", home: "Tick a service, then pick your area.", other: "Ask for a day and a time." };
export type Does = { path: string; does: [string, string][] };

/** Three made-up businesses of a kind, each with a page of its own, and one of them working on a phone beside what that kind gets. */
export function Gallery({ cards, does, start, fixed }: { cards: Record<TradeId, SampleCard[]>; does: Record<TradeId, Does>; start: TradeId; /** On the page for one kind. */ fixed?: boolean }) {
  const [asked, setTrade] = useState<TradeId>(start), trade = useDrawn(asked, (t) => cards[t].map((x) => x.rich.idea)), [on, setOn] = useState(0), list = useRef<HTMLUListElement>(null), phone = useRef<HTMLDivElement>(null), [near, setNear] = useState(false), T = TRADE[trade];
  // On a touch screen the drawing in the middle moves, with a mouse the one under the pointer.
  useEffect(() => {
    setOn(0); list.current?.scrollTo({ left: 0 });
    if (!matchMedia("(hover:none)").matches || !list.current) return;
    const o = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) setOn(Number((x.target as HTMLElement).dataset.i)); }), { threshold: 0.9 });
    [...list.current.children].forEach((x) => o.observe(x));
    return () => o.disconnect();
  }, [trade]);
  // The working sample is a whole page, so it waits until someone is close to it.
  useEffect(() => { const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { setNear(true); o.disconnect(); } }, { rootMargin: "500px" }); o.observe(phone.current!); return () => o.disconnect(); }, []);
  return (<>
    {!fixed && <fieldset className="chips kindchips"><legend className="sr">Kind of business</legend>{TRADES.map((t) => <label key={t}><input type="radio" name="galleryKind" checked={t === asked} onChange={() => setTrade(t)} /><span>{SHORT[t]}</span></label>)}</fieldset>}
    <ul className="looks3" ref={list} tabIndex={0} aria-label={`Sample sites: ${T.label}`}>{cards[trade].map((x, i) => (
      <li key={`${trade}${x.id}`} data-i={i} style={{ ...richVars(x.rich, "", true), "--d": `${i * 90}ms` } as CSSProperties} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }}>
        <a href={`/design/${trade}/${x.id}`}>
          <span className={`sc-pic mini fr-${x.rich.frame} ${on === i ? "alive" : ""} ${wide(x.rich) ? "wide" : ""}`} aria-hidden="true"><Stage rich={x.rich} trade={trade} moving={on === i} id={`g${trade}${i}`} /><span className="sc-say"><b>{x.line}</b><span className="p"><span>{ASK[trade].en}</span></span></span></span>
          <span className="look-foot"><b>{x.name}</b><span>Open the site <span className="arrow" aria-hidden="true">→</span></span></span>
        </a></li>))}</ul>
    <div className="works" ref={phone}>
      <figure><div className="device">{near && <iframe key={trade} title={`A working sample site, with made-up details: ${T.label}`} src={`/design/${trade}/${cards[trade][0].id}`} loading="lazy" onLoad={(e) => e.currentTarget.contentDocument?.documentElement.style.setProperty("scrollbar-width", "none")} />}</div></figure>
      <div><p className="eyebrow">This one works</p><h3 className="works-h">{HINT[trade]}</h3>
        <dl className="does">{does[trade].does.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        <div className="actions"><a className="btn btn-primary" href={`/register?trade=${trade}`}>Build one like this <span className="arrow" aria-hidden="true">→</span></a>{!fixed && <a className="btn btn-ghost" href={`/for/${does[trade].path}`}>More for {trade === "other" ? "any business" : { clinic: "clinics", salon: "salons", classes: "classes", food: "kitchens", gym: "studios", shop: "shops", home: "home services" }[trade]}</a>}</div>
        <p className="muted small">Every business shown here is made up. Yours gets a drawing, colours and an order of its own, and you can change any of it with a tap.</p></div>
    </div>
  </>);
}
