"use client";
import { useEffect, useRef, useState } from "react";
import { RichMini } from "@/components/mini";
import type { SampleCard } from "@/lib/sample-of";
import { TRADE } from "@/lib/trades";
import type { TradeId } from "@/lib/types";
const FIRST: Record<string, string> = { batch: "Ask for a trial", table: "See the menu", visit: "Ask for a visit", "": "See the shelf", time: "Ask for a time" };
/** Three made-up businesses of one kind, each with a page of its own. */
export function WorldsRow({ trade, cards }: { trade: TradeId; cards: SampleCard[] }) {
  const [on, setOn] = useState(-1), list = useRef<HTMLUListElement>(null), T = TRADE[trade];
  // With a mouse, the drawing under the pointer moves. On a touch screen, the one in the middle does.
  useEffect(() => {
    if (!matchMedia("(hover:none)").matches || !list.current) return;
    const o = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) setOn(Number((x.target as HTMLElement).dataset.i)); }), { threshold: 0.95 });
    [...list.current.children].forEach((x) => o.observe(x)); list.current.scrollTo({ left: 0 });
    return () => o.disconnect();
  }, [trade]);
  return (
    <ul className="worlds" ref={list} tabIndex={0} aria-label="Sample sites">{cards.map((x, i) => <li key={`${trade}${x.id}`} data-i={i} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }}><a href={`/design/${trade}/${x.id}`}><RichMini rich={x.rich} trade={trade} line={x.line} first={FIRST[T.asks]} alive={on === i} id={`${trade}${i}`} /><h3>{x.name}</h3><span>See it full size</span></a></li>)}</ul>);
}
