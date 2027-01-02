"use client";
import { useState } from "react";
import { Mini } from "@/components/mini";
import { LETTER, PAINT } from "@/lib/looks";
import { TRADE } from "@/lib/trades";
import { LETTERS, PAINTS, WORLDS } from "@/lib/types";
import { WORLD } from "@/lib/worlds";
import type { P } from "./fields";

/** The look of a site with one of the older designs. */
export function Look({ site: s, edit }: P) {
  const line = s.name.en || `Your ${TRADE[s.trade].one}`, own = TRADE[s.trade].worlds, [all, setAll] = useState(!own.includes(s.world)), list = all ? [...own, ...WORLDS.filter((w) => !own.includes(w))] : own;
  return (<>
    <fieldset className="looks"><legend>Design</legend>{list.map((w) => <label key={w}><input type="radio" name="world" checked={s.world === w} onChange={() => edit({ world: w })} /><Mini world={w} tone={s.tone} line={line} alive={s.world === w} /><span>{WORLD[w].name}</span></label>)}</fieldset>
    {!all && <button type="button" className="link" onClick={() => setAll(true)}>See the designs made for others too</button>}
    <fieldset className="plainset"><legend>Time of day</legend><div className="seg">{([0, 1] as const).map((t) => <button key={t} type="button" aria-pressed={!s.clock && s.tone === t} onClick={() => edit({ tone: t, clock: false })}>{WORLD[s.world].toneNames[t]}</button>)}<button type="button" aria-pressed={s.clock} onClick={() => edit({ clock: true })}>By the clock</button></div>{s.clock && <small>{WORLD[s.world].toneNames[0]} by day, {WORLD[s.world].toneNames[1].toLowerCase()} from 6 in the evening.</small>}</fieldset>
    <fieldset className="plainset"><legend>Opening</legend><div className="seg">{(["side", "middle", "photo"] as const).map((x) => <button key={x} type="button" aria-pressed={s.opening === x} onClick={() => edit({ opening: x })}>{{ side: "Side by side", middle: "Words on top", photo: "Your photo" }[x]}</button>)}</div>{s.opening === "photo" && !s.photo && <small className="bad">Add a main photo under Photos and logo. Until then the drawing is shown.</small>}</fieldset>
    <fieldset className="paints"><legend>Colour of buttons and boards</legend>{PAINTS.map((x) => { const c = x ? PAINT[x] : WORLD[s.world].tones[s.tone], name = x ? PAINT[x].name : "The design’s own"; return <label key={x || "own"}><input type="radio" name="paint" aria-label={name} checked={s.paint === x} onChange={() => edit({ paint: x })} /><span style={{ background: `linear-gradient(135deg,${c.band} 62%,${c.pop} 62%)` }} /><b>{name}</b></label>; })}</fieldset>
    <fieldset className="letters"><legend>Lettering</legend>{LETTERS.map((x) => { const f = x ? LETTER[x] : { css: WORLD[s.world].font, weight: WORLD[s.world].weight, name: "The design’s own" }; return <label key={x || "own"}><input type="radio" name="letters" aria-label={f.name} checked={s.letters === x} onChange={() => edit({ letters: x })} /><span style={{ fontFamily: f.css, fontWeight: f.weight }}>{x ? f.name : "Its own"} दुकान</span></label>; })}</fieldset>
    <fieldset className="plainset"><legend>Movement</legend><div className="seg">{(["lively", "calm", "still"] as const).map((x) => <button key={x} type="button" aria-pressed={s.motion === x} onClick={() => edit({ motion: x })}>{{ lively: "Lively", calm: "Calm", still: "Still" }[x]}</button>)}</div></fieldset>
    <fieldset className="plainset"><legend>Corners</legend><div className="seg">{(["soft", "square"] as const).map((x) => <button key={x} type="button" aria-pressed={s.corners === x} onClick={() => edit({ corners: x })}>{{ soft: "Soft", square: "Square" }[x]}</button>)}</div></fieldset>
    <p className="small">Changes to the look go live at once, without a new approval.</p></>);
}
