"use client";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { Rich, TradeId } from "@/lib/types";
import { css, tokens } from "@/rich/colours";
import { IDEAS } from "@/rich/ideas";
import { ground, backdrop } from "@/rich/places";
import type { Light, Room } from "@/rich/kit";

/** The room for a wide or a tall picture. A page whose subject stands on the left is the same drawing, mirrored. */
export function roomOf(r: Rich, tall: boolean, trade: TradeId, light: Light = r.light): Room {
  const mid = !tall && r.frame === "middle";
  return tall ? { W: 440, H: 560, tall, cx: 0.52, k: 0.8, base: 504, place: r.place, light, seed: r.seed, cast: r.cast, mid: false, trade } : { W: 1440, H: 860, tall, cx: mid ? 0.5 : 0.74, k: mid ? 0.86 : 1.12, base: 748, place: r.place, light, seed: r.seed, cast: r.cast, mid, trade };
}
const inner = (r: Rich, R: Room) => { const s = IDEAS[r.idea].scene(R); return r.frame === "left" ? `<g transform="translate(${R.W} 0) scale(-1 1)">${s}</g>` : s; };
const sky = (id: string, R: Room) => `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--sk1)"/><stop offset="1" style="stop-color:var(--sk2)"/></linearGradient></defs><rect width="${R.W}" height="${R.H}" fill="url(#${id})"/>`;

/** One scene. Everything in it comes from our own drawing code; nothing an owner typed or an AI wrote is ever put into the markup. */
export const Stage = memo(function Stage({ rich, trade, tall = false, light, moving, gust, label, id, className = "", onTap }: { rich: Rich; trade: TradeId; tall?: boolean; light?: Light; moving?: boolean; gust?: number; label?: string; id: string; className?: string; onTap?: (el: Element) => void }) {
  const ref = useRef<SVGSVGElement>(null), R = useMemo(() => roomOf(rich, tall, trade, light ?? rich.light), [rich, tall, trade, light]), html = useMemo(() => ({ __html: sky(id, R) + inner(rich, R) }), [id, rich, R]) /* the same object each time, or React 19 draws it all again */, blow = useRef(0);
  useEffect(() => { if (gust) { blow.current = performance.now(); const el = ref.current; el?.classList.remove("gust"); void el?.getBoundingClientRect(); el?.classList.add("gust"); const t = setTimeout(() => el?.classList.remove("gust"), 2600); return () => clearTimeout(t); } }, [gust]);
  useEffect(() => {
    const el = ref.current, live = IDEAS[rich.idea].live;
    if (!el || !live || !moving || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    let frame = 0, seen = false, last = 0, wind = 1; const t0 = performance.now(), restart = rich.idea === "shutter";
    const step = (now: number) => {
      frame = seen && !document.hidden ? requestAnimationFrame(step) : 0;
      if (now - last < 32) return; last = now; // thirty pictures a second is plenty and leaves a small phone cool
      const since = (now - blow.current) / 1000, want = blow.current ? 1 + 1.8 * Math.max(0, 1 - since / 2.4) : 1; wind += (want - wind) * 0.12;
      live(el, R, restart && blow.current ? since : (now - t0) / 1000, wind);
    };
    const go = () => { if (seen && !document.hidden && !frame) frame = requestAnimationFrame(step); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }); io.observe(el); document.addEventListener("visibilitychange", go);
    return () => { cancelAnimationFrame(frame); io.disconnect(); document.removeEventListener("visibilitychange", go); };
  }, [R, rich.idea, moving]);
  const anchor = tall ? "xMidYMax" : rich.frame === "left" ? "xMinYMax" : rich.frame === "middle" ? "xMidYMax" : "xMaxYMax";
  return <svg ref={ref} className={`stage ${className}`} viewBox={`0 0 ${R.W} ${R.H}`} preserveAspectRatio={`${anchor} slice`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} onClick={onTap ? (e) => onTap(e.target as Element) : undefined} dangerouslySetInnerHTML={html} />;
});
/** The place alone, as a wide strip beside the address. */
export const PlaceStrip = memo(function PlaceStrip({ rich, trade, id, light }: { rich: Rich; trade: TradeId; id: string; light: Light }) {
  const R: Room = { ...roomOf(rich, false, trade, light), W: 900, H: 560, base: 486, cx: 0.5, mid: true };
  return <svg className="stage" viewBox="0 0 900 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: `${sky(id, R)}${backdrop(R, { ground: false })}${ground(R)}` }} />;
});
/** A small piece of the page's idea: a bead for a list, a length of its thread, or the thing that grows. */
export const Bit = memo(function Bit({ rich, i = 0, size = 40, className = "" }: { rich: Rich; i?: number; size?: number; className?: string }) { return <svg className={`bit ${className}`} viewBox="-22 -22 44 44" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: IDEAS[rich.idea].mark(i, rich.cast) }} />; });
export const Wire = memo(function Wire({ rich, len = 1600, className = "", down }: { rich: Rich; len?: number; className?: string; down?: boolean }) { const w = IDEAS[rich.idea].wire(len, rich.cast); return <svg className={`wire ${down ? "down" : ""} ${className}`} viewBox={down ? `-20 0 40 ${len}` : `0 -20 ${len} 40`} preserveAspectRatio={down ? "xMidYMin slice" : "xMinYMid slice"} aria-hidden="true" dangerouslySetInnerHTML={{ __html: down ? `<g transform="rotate(90)">${w}</g>` : w }} />; });
export const Grow = memo(function Grow({ rich, t, className = "" }: { rich: Rich; t: number; className?: string }) { return <svg className={`grow ${className}`} viewBox="0 0 400 400" aria-hidden="true" dangerouslySetInnerHTML={{ __html: IDEAS[rich.idea].grow(t, rich.cast) }} />; });

/** The same thing, growing once as it comes into view. */
export function Growing({ rich, t }: { rich: Rich; t: number }) {
  const ref = useRef<HTMLDivElement>(null), [now, setNow] = useState(t);
  useEffect(() => {
    const el = ref.current; if (!el || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    let f = 0, from = 0; const step = (at: number) => { from ||= at; const u = Math.min(1, (at - from) / 1500); setNow(Math.round((0.08 + (t - 0.08) * (1 - (1 - u) ** 3)) * 40) / 40); if (u < 1) f = requestAnimationFrame(step); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); f = requestAnimationFrame(step); } }, { threshold: 0.35 }); io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(f); };
  }, [t]);
  return <div ref={ref}><Grow rich={rich} t={now} /></div>;
}

export const lightAt = (min: number): Light => (min < 420 || min >= 1185 ? "night" : min < 540 ? "dawn" : min < 1035 ? "day" : "dusk");
/** The page's colours as one style sheet: by day, and for a phone set to dark. Values are hex colours from our own table. */
export const paint = (r: Rich, sel: string, evening: boolean) => { const day = tokens(r.family, evening ? "night" : r.light, r.light === "night" || evening, r.seed), night = tokens(r.family, "night", true, r.seed); return `${sel}{${css(day)};color-scheme:${r.light === "night" || evening ? "dark" : "light"}}@media(prefers-color-scheme:dark){${sel}{${css(night)};color-scheme:dark}}`; };
export const skyVars = (r: Rich, light: Light) => tokens(r.family, light, false, r.seed);
