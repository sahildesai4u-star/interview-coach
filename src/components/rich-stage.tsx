"use client";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Rich, TradeId } from "@/lib/types";
import { css, tokens } from "@/rich/colours";
import { FACTS } from "@/rich/idea-facts";
import type { Drawing } from "@/rich/ideas";
import type { Light, Room } from "@/rich/kit";
import { calm, IDEA, PLACES, useArt } from "./art";

/** The room for a wide or a tall picture. A page whose subject stands on the left is the same drawing, mirrored. */
export function roomOf(r: Rich, tall: boolean, trade: TradeId, light: Light = r.light): Room {
  const mid = !tall && r.frame === "middle";
  return tall ? { W: 440, H: 560, tall, cx: 0.52, k: 0.8, base: 504, place: r.place, light, seed: r.seed, cast: r.cast, mid: false, trade } : { W: 1440, H: 860, tall, cx: mid ? 0.5 : 0.74, k: mid ? 0.86 : 1.12, base: 748, place: r.place, light, seed: r.seed, cast: r.cast, mid, trade };
}
const inner = (r: Rich, R: Room, I: Drawing) => { const s = I.scene(R); return r.frame === "left" ? `<g transform="translate(${R.W} 0) scale(-1 1)">${s}</g>` : s; };
const sky = (id: string, R: Room) => `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--sk1)"/><stop offset="1" style="stop-color:var(--sk2)"/></linearGradient></defs><rect width="${R.W}" height="${R.H}" fill="url(#${id})"/>`;

/** One scene. Everything in it comes from our own drawing code; nothing an owner typed or an AI wrote is ever put into the markup. */
export const Stage = memo(function Stage({ rich, trade, tall = false, light, moving, gust, label, id, className = "", onTap }: { rich: Rich; trade: TradeId; tall?: boolean; light?: Light; moving?: boolean; gust?: number; label?: string; id: string; className?: string; onTap?: (el: Element) => void }) {
  const ref = useRef<SVGSVGElement>(null), R = useMemo(() => roomOf(rich, tall, trade, light ?? rich.light), [rich, tall, trade, light]), blow = useRef(0), from = IDEA[rich.idea];
  const { html, hold } = useArt(from, `scene ${id} ${rich.idea} ${rich.frame} ${JSON.stringify(R)}`, (I) => sky(id, R) + inner(rich, R, I), true), put = useCallback((el: SVGSVGElement | null) => { ref.current = el; hold(el); }, [hold]);
  useEffect(() => { if (gust) { blow.current = performance.now(); const el = ref.current; el?.classList.remove("gust"); void el?.getBoundingClientRect(); el?.classList.add("gust"); const t = setTimeout(() => el?.classList.remove("gust"), 2600); return () => clearTimeout(t); } }, [gust]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !FACTS[rich.idea].moves || !moving || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    let live: Drawing["live"], frame = 0, seen = false, asked = false, last = 0, wind = 1, t0 = 0, gone = false, wait = () => {}; const restart = rich.idea === "shutter";
    const step = (now: number) => {
      frame = seen && !document.hidden ? requestAnimationFrame(step) : 0;
      if (now - last < 32) return; last = now; // thirty pictures a second is plenty and leaves a small phone cool
      const since = (now - blow.current) / 1000, want = blow.current ? 1 + 1.8 * Math.max(0, 1 - since / 2.4) : 1; wind += (want - wind) * 0.12;
      live!(el, R, restart && blow.current ? since : (now - t0) / 1000, wind);
    };
    const go = () => { if (live && seen && !document.hidden && !frame) frame = requestAnimationFrame(step); };
    // The code that moves it comes once the page has loaded and the scene is in sight, so it never holds up the page itself.
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); if (seen && !asked) { asked = true; wait = calm(() => from.get().then((I) => { if (!gone) { live = I.live; t0 = performance.now(); go(); } }, () => { asked = false; })); } }); io.observe(el); document.addEventListener("visibilitychange", go);
    return () => { gone = true; wait(); cancelAnimationFrame(frame); io.disconnect(); document.removeEventListener("visibilitychange", go); };
  }, [R, rich.idea, from, moving]);
  const anchor = tall ? "xMidYMax" : rich.frame === "left" ? "xMinYMax" : rich.frame === "middle" ? "xMidYMax" : "xMaxYMax";
  return <svg ref={put} className={`stage ${className}`} viewBox={`0 0 ${R.W} ${R.H}`} preserveAspectRatio={`${anchor} slice`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} onClick={onTap ? (e) => onTap(e.target as Element) : undefined} suppressHydrationWarning dangerouslySetInnerHTML={html} />;
});
/** The place alone, as a wide strip beside the address. */
export const PlaceStrip = memo(function PlaceStrip({ rich, trade, id, light }: { rich: Rich; trade: TradeId; id: string; light: Light }) {
  const R: Room = { ...roomOf(rich, false, trade, light), W: 900, H: 560, base: 486, cx: 0.5, mid: true }, { html, hold } = useArt(PLACES, `place ${id} ${JSON.stringify(R)}`, (P) => `${sky(id, R)}${P.backdrop(R, { ground: false })}${P.ground(R)}`, true);
  return <svg ref={hold} className="stage" viewBox="0 0 900 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={html} />;
});
/** A small piece of the page's idea: a bead for a list, a length of its thread, or the thing that grows. */
export const Bit = memo(function Bit({ rich, i = 0, size = 40, className = "", style }: { rich: Rich; i?: number; size?: number; className?: string; style?: CSSProperties }) { const { html, hold } = useArt(IDEA[rich.idea], `bit ${rich.idea} ${rich.cast} ${i}`, (I) => I.mark(i, rich.cast)); return <svg ref={hold} className={`bit ${className}`} viewBox="-22 -22 44 44" width={size} height={size} style={style} aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={html} />; });
export const Wire = memo(function Wire({ rich, len = 1600, className = "", down }: { rich: Rich; len?: number; className?: string; down?: boolean }) { const { html, hold } = useArt(IDEA[rich.idea], `wire ${rich.idea} ${rich.cast} ${len} ${down ? "down" : ""}`, (I) => { const w = I.wire(len, rich.cast); return down ? `<g transform="rotate(90)">${w}</g>` : w; }); return <svg ref={hold} className={`wire ${down ? "down" : ""} ${className}`} viewBox={down ? `-20 0 40 ${len}` : `0 -20 ${len} 40`} preserveAspectRatio={down ? "xMidYMin slice" : "xMinYMid slice"} aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={html} />; });
export const Grow = memo(function Grow({ rich, t, className = "" }: { rich: Rich; t: number; className?: string }) { const { html, hold } = useArt(IDEA[rich.idea], `grow ${rich.idea} ${rich.cast} ${t}`, (I) => I.grow(t, rich.cast)); return <svg ref={hold} className={`grow ${className}`} viewBox="0 0 400 400" aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={html} />; });

/** The same thing, growing once as it comes into view. */
export function Growing({ rich, t }: { rich: Rich; t: number }) {
  const ref = useRef<HTMLDivElement>(null), [now, setNow] = useState(t);
  useEffect(() => {
    const el = ref.current; if (!el || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    let f = 0, from = 0, gone = false; const step = (at: number) => { from ||= at; const u = Math.min(1, (at - from) / 1500); setNow(Math.round((0.08 + (t - 0.08) * (1 - (1 - u) ** 3)) * 40) / 40); if (u < 1) f = requestAnimationFrame(step); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); const since = performance.now(); /* too late to grow once someone has looked at it a while */ IDEA[rich.idea].get().then(() => { if (!gone && performance.now() - since < 600) f = requestAnimationFrame(step); }, () => {}); } }, { threshold: 0.35 }); io.observe(el);
    return () => { gone = true; io.disconnect(); cancelAnimationFrame(f); };
  }, [t, rich.idea]);
  return <div ref={ref}><Grow rich={rich} t={now} /></div>;
}

export const lightAt = (min: number): Light => (min < 420 || min >= 1185 ? "night" : min < 540 ? "dawn" : min < 1035 ? "day" : "dusk");
/** The page's colours as one style sheet: by day, and for a phone set to dark. Values are hex colours from our own table. */
export const paint = (r: Rich, sel: string, evening: boolean) => { const day = tokens(r.family, evening ? "night" : r.light, r.light === "night" || evening, r.seed), night = tokens(r.family, "night", true, r.seed); return `${sel}{${css(day)};color-scheme:${r.light === "night" || evening ? "dark" : "light"}}@media(prefers-color-scheme:dark){${sel}{${css(night)};color-scheme:dark}}`; };
export const skyVars = (r: Rich, light: Light) => tokens(r.family, light, false, r.seed);
