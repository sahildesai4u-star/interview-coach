"use client";
import { useEffect, useRef, useState } from "react";
import { Mini } from "@/components/mini";
import { WORLD } from "@/lib/worlds";
import { WORLDS } from "@/lib/types";
const LINES = { rangoli: "Skin, hair and nails", mor: "Eye tests, glasses and cataract", mela: "Small teeth, small patients, no fear", warli: "The doctor your whole village knows", diya: "Ayurveda, by appointment", barsaat: "Cough, cold, fever and lungs", neem: "Close to home, for the whole family", kites: "Newborns to teenagers", lotus: "Care before, during and after birth", mogra: "Teeth and gums, for all ages", sealink: "Moving again after an injury", jaali: "Many doctors, one front door" };
export function WorldsRow() {
  const [tone, setTone] = useState<0 | 1>(0), [on, setOn] = useState(-1), list = useRef<HTMLUListElement>(null);
  // With a mouse, the design under the pointer moves. On a touch screen, the one in the middle does.
  useEffect(() => {
    if (!matchMedia("(hover:none)").matches || !list.current) return;
    const o = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) setOn(Number((x.target as HTMLElement).dataset.i)); }), { threshold: 0.95 });
    [...list.current.children].forEach((x) => o.observe(x));
    return () => o.disconnect();
  }, []);
  return (<>
    <div className="seg" role="group" aria-label="Time of day"><button type="button" aria-pressed={tone === 0} onClick={() => setTone(0)}>Day</button><button type="button" aria-pressed={tone === 1} onClick={() => setTone(1)}>Evening</button></div>
    <ul className="worlds" ref={list} tabIndex={0} aria-label="Twelve designs">{WORLDS.map((w, i) => <li key={w} data-i={i} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }}><a href={`/design/${w}`}><Mini world={w} tone={tone} line={LINES[w]} alive={on === i} /><h3>{WORLD[w].name}</h3><p>{WORLD[w].for}</p><span>See it full size</span></a></li>)}</ul></>);
}
