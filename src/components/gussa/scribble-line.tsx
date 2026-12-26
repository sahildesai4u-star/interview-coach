"use client";

import { useEffect, useRef } from "react";
import { heatColor, scribble } from "@/lib/gussa/scribble";

type Props = {
  /** 0 to 100. The drawing eases towards it. */
  temper: number;
  /** Loudness right now, 0 to 1. Read on every frame. */
  level?: () => number;
  seed?: number;
  /** Line width in CSS pixels. */
  pen?: number;
  color?: string;
  /** Holds still, for small pictures. */
  still?: boolean;
  /** Stops moving while something else covers it. */
  paused?: boolean;
  className?: string;
};

/** The customer's temper as one pen line that never sits still. */
export default function ScribbleLine({ temper, level, seed = 2, pen = 2.4, color, still = false, paused = false, className = "" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const goal = useRef(temper);
  const loud = useRef(level);
  const rest = useRef(paused);
  const kick = useRef<() => void>(() => undefined);
  goal.current = temper;
  loud.current = level;
  rest.current = paused;

  useEffect(() => { kick.current(); }, [temper]);

  useEffect(() => {
    const c = ref.current, g = c?.getContext("2d", { willReadFrequently: true }); // drawn by the processor: graphics chips choke on a line that crosses itself this often
    if (!c || !g) return;
    const calm = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, now = goal.current, amp = 0, raf = 0, last = 0, seen = true;
    const size = () => {
      const r = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      if (!r.width || !r.height) return;
      w = r.width; h = r.height;
      c.width = Math.round(w * d); c.height = Math.round(h * d);
      g.setTransform(d, 0, 0, d, 0, 0);
      paint(performance.now());
    };
    const paint = (t: number) => {
      const heat = now / 100;
      const p = scribble({ heat, seed, w, h, amp, time: calm ? 0 : t / 1000, boil: calm ? 0 : Math.floor(t / 95) % 97, n: w < 160 ? 260 : 620, size: loud.current ? 0.8 : 0.92 });
      g.clearRect(0, 0, w, h);
      g.lineJoin = "round"; g.lineCap = "round";
      g.strokeStyle = color || heatColor(heat);
      const draw = (width: number, alpha: number, dx: number) => {
        g.globalAlpha = alpha; g.lineWidth = width;
        g.beginPath(); g.moveTo(p[0] + dx, p[1]);
        for (let i = 1; i < p.length / 2 - 1; i++) g.quadraticCurveTo(p[i * 2] + dx, p[i * 2 + 1], (p[i * 2] + p[i * 2 + 2]) / 2 + dx, (p[i * 2 + 1] + p[i * 2 + 3]) / 2);
        g.stroke();
      };
      draw(pen, 1, 0);
      if (w >= 160) draw(pen * 0.5, 0.35, pen * 0.7); // a second, fainter pass, like a pen going over itself
      g.globalAlpha = 1;
    };
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (!seen || rest.current || t - last < 32) return; // 30 pictures a second is plenty for a hand-drawn line
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      now += (goal.current - now) * Math.min(1, dt * 2.6);
      const l = loud.current?.() ?? 0;
      amp += (l - amp) * (l > amp ? 0.55 : 0.18);
      paint(t);
    };
    kick.current = () => { if (calm && w) { now = goal.current; paint(0); } };
    const ro = new ResizeObserver(size);
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(c);
    size();
    if (!calm) raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [seed, pen, color, still]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
