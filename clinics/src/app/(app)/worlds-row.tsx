"use client";
import { useEffect, useRef, useState } from "react";
import { Mini } from "@/components/mini";
import { WORLD } from "@/lib/worlds";
import { TRADE } from "@/lib/trades";
import type { TradeId, WorldId } from "@/lib/types";
const CLINIC: Partial<Record<WorldId, string>> = { rangoli: "Skin, hair and nails", mor: "Eye tests, glasses and cataract", mela: "Small teeth, small patients, no fear", warli: "The doctor your whole village knows", diya: "Ayurveda, by appointment", barsaat: "Cough, cold, fever and lungs", neem: "Close to home, for the whole family", kites: "Newborns to teenagers", lotus: "Care before, during and after birth", mogra: "Teeth and gums, for all ages", sealink: "Moving again after an injury", jaali: "Many doctors, one front door" };
const lineOf = (t: TradeId, w: WorldId, i: number) => (t === "clinic" ? CLINIC[w] : undefined) ?? TRADE[t].kinds.find((k) => k.world === w)?.line ?? TRADE[t].kinds[i % TRADE[t].kinds.length].line;
const FIRST: Record<string, string> = { batch: "Ask for a trial", table: "See the menu", visit: "Ask for a visit", "": "See the shelf", time: "Ask for a time" };
/** The designs that suit one kind of business. */
export function WorldsRow({ trade }: { trade: TradeId }) {
  const [tone, setTone] = useState<0 | 1>(0), [on, setOn] = useState(-1), list = useRef<HTMLUListElement>(null), T = TRADE[trade];
  // With a mouse, the design under the pointer moves. On a touch screen, the one in the middle does.
  useEffect(() => {
    if (!matchMedia("(hover:none)").matches || !list.current) return;
    const o = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) setOn(Number((x.target as HTMLElement).dataset.i)); }), { threshold: 0.95 });
    [...list.current.children].forEach((x) => o.observe(x)); list.current.scrollTo({ left: 0 });
    return () => o.disconnect();
  }, [trade]);
  return (<>
    <div className="seg" role="group" aria-label="Time of day"><button type="button" aria-pressed={tone === 0} onClick={() => setTone(0)}>Day</button><button type="button" aria-pressed={tone === 1} onClick={() => setTone(1)}>Evening</button></div>
    <ul className="worlds" ref={list} tabIndex={0} aria-label="Designs">{T.worlds.map((w, i) => <li key={`${trade}${w}`} data-i={i} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }}><a href={`/design/${trade}/${w}`}><Mini world={w} tone={tone} line={lineOf(trade, w, i)} first={FIRST[T.asks]} alive={on === i} /><h3>{WORLD[w].name}</h3><span>See it full size</span></a></li>)}</ul></>);
}
