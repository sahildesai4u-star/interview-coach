"use client";
import { useState } from "react";
import { Mini } from "@/components/mini";
import { WORLD } from "@/lib/worlds";
import { WORLDS } from "@/lib/types";
const LINES = { neem: "Close to home, for the whole family", kites: "Newborns to teenagers", lotus: "Care before, during and after birth", mogra: "Teeth and gums, for all ages", sealink: "Moving again after an injury", jaali: "Many doctors, one front door" };
export function WorldsRow() {
  const [tone, setTone] = useState<0 | 1>(0);
  return (<>
    <div className="seg" role="group" aria-label="Time of day"><button type="button" aria-pressed={tone === 0} onClick={() => setTone(0)}>Day</button><button type="button" aria-pressed={tone === 1} onClick={() => setTone(1)}>Evening</button></div>
    <ul className="worlds" tabIndex={0} aria-label="Six designs">{WORLDS.map((w) => <li key={w}><Mini world={w} tone={tone} line={LINES[w]} /><h3>{WORLD[w].name}</h3><p>{WORLD[w].for}</p></li>)}</ul></>);
}
