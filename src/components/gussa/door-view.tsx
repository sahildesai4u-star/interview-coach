"use client";

import { useEffect, useRef } from "react";
import { CloseIcon, Marked, Spoken } from "./bits";
import type { Call } from "./use-call";

const NAMES = { meera: "Meera, HR", arvind: "Arvind, support floor" };

/** The next room, seen from the dark corridor: a door that isn't quite shut, and two people who think you've gone. */
function Scene({ talking, open, level }: { talking: "meera" | "arvind" | null; open: number; level: () => number }) {
  const box = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0, amp = 0, last = 0, was = -1;
    const f = (t: number) => {
      id = requestAnimationFrame(f);
      if (t - last < 45) return; // a shoulder moving 20 times a second is plenty
      last = t;
      amp += (level() - amp) * 0.4;
      const now = Math.round(amp * 40) / 40;
      if (now !== was) { was = now; box.current?.style.setProperty("--amp", String(now)); }
    };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [level]);
  return (
    <svg ref={box} viewBox="0 0 640 520" preserveAspectRatio="xMidYMid slice" className="gussa-scene" data-talking={talking || ""} style={{ ["--open" as string]: open }} aria-hidden="true">
      <defs>
        <linearGradient id="g-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbfddc" /><stop offset="0.55" stopColor="#eef59a" /><stop offset="1" stopColor="#dfe97a" /></linearGradient>
        <linearGradient id="g-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8f55c" stopOpacity="0.5" /><stop offset="1" stopColor="#e8f55c" stopOpacity="0" /></linearGradient>
        <linearGradient id="g-slab" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2c3f6b" /><stop offset="0.08" stopColor="#1d2c50" /><stop offset="1" stopColor="#172443" /></linearGradient>
        <radialGradient id="g-spill" cx="0.5" cy="0.45" r="0.5"><stop offset="0" stopColor="#e8f55c" stopOpacity="0.3" /><stop offset="1" stopColor="#e8f55c" stopOpacity="0" /></radialGradient>
        <linearGradient id="g-ground"><stop offset="0" stopColor="#080e20" stopOpacity="0" /><stop offset="0.3" stopColor="#080e20" /><stop offset="0.7" stopColor="#080e20" /><stop offset="1" stopColor="#080e20" stopOpacity="0" /></linearGradient>
        <clipPath id="g-hole"><rect x="190" y="52" width="260" height="368" /></clipPath>
      </defs>
      <rect width="640" height="520" fill="#0d1630" />
      <rect y="420" width="640" height="100" fill="url(#g-ground)" />
      <rect className="g-spill" x="20" y="0" width="600" height="520" fill="url(#g-spill)" />
      {/* light across the corridor floor */}
      <g className="g-beam"><polygon points="190,420 450,420 560,520 60,520" fill="url(#g-floor)" /></g>
      <g clipPath="url(#g-hole)">
        <rect x="190" y="52" width="260" height="368" fill="url(#g-room)" />
        {/* a window blind and a clock on their back wall */}
        <g stroke="#c9d45e" strokeWidth="2" opacity="0.8"><path d="M212 92h86M212 104h86M212 116h86M212 128h86M212 140h86" /><circle cx="400" cy="112" r="19" fill="none" /><path d="M400 112v-11M400 112l8 5" /></g>
        <g className="g-person g-meera" fill="#14213d">
          <path d="M196 420c0-70 14-112 40-122 8-3 13-8 13-16v-10h26v10c0 8 5 13 13 16 26 10 38 52 38 122z" />
          <ellipse cx="262" cy="243" rx="27" ry="33" />
          <circle cx="238" cy="212" r="17" />
          <path d="M234 240c0-26 12-40 30-40s28 16 27 38c-14-3-24-12-29-22-4 12-14 21-28 24z" />
        </g>
        <g className="g-person g-arvind" fill="#1b2b52">
          <path d="M322 420c0-66 12-104 38-114 8-3 12-8 12-15v-9h28v9c0 7 5 12 13 15 26 10 40 48 40 114z" />
          <ellipse cx="386" cy="253" rx="28" ry="35" />
          <path d="M357 246c-2-25 10-38 30-38 18 0 31 12 29 38-7-11-17-17-29-17s-23 6-30 17z" />
          <path d="M360 254h22m8 0h22" stroke="#eef59a" strokeWidth="2.5" fill="none" /><rect x="361" y="248" width="20" height="13" rx="5" fill="none" stroke="#eef59a" strokeWidth="2.5" /><rect x="391" y="248" width="20" height="13" rx="5" fill="none" stroke="#eef59a" strokeWidth="2.5" />
        </g>
        {/* the table, two glasses of chai, and your sheet */}
        <rect x="180" y="368" width="290" height="60" fill="#0f1a35" />
        <g fill="#c98b4a"><path d="M292 344h20l-3 24h-14z" /><path d="M352 344h20l-3 24h-14z" /></g>
        <g className="g-steam" stroke="#14213d" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.35"><path d="M302 338c-4-7 4-10 0-18" /><path d="M362 338c-4-7 4-10 0-18" /></g>
      </g>
      {/* the door itself, hinged on the right */}
      <g className="g-slab">
        <path d="M190 40 450 52v368l-260 14z" fill="url(#g-slab)" />
        <path d="M214 74l208 9v138l-208 3zM214 248l208-2v142l-208 9z" fill="none" stroke="#2f437233" strokeWidth="3" />
        <circle cx="212" cy="240" r="8" fill="#e8f55c" />
      </g>
      <path d="M184 420V46h272v374" fill="none" stroke="#26375f" strokeWidth="11" />
    </svg>
  );
}

export default function DoorView({ call, onClose }: { call: Call; onClose: () => void }) {
  const { v } = call;
  const paper = useRef<HTMLDivElement>(null);
  const cap = v.caption && v.caption.who !== "them" ? v.caption : null;
  const newest = v.shown.at(-1);
  const talk = v.stage === "talk";
  const done = v.stage === "sheet";
  const { audioLevel } = call;

  // Keep the line they are talking about in view.
  useEffect(() => {
    if (newest == null) return;
    const box = paper.current, row = box?.querySelector<HTMLElement>(`[data-marks~="${newest}"]`);
    if (!box || !row) return;
    box.scrollTo({ top: Math.max(0, row.offsetTop - box.clientHeight * 0.28), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [newest]);

  return (
    <div className={`gussa-door ${done ? "is-done" : ""}`} inert={done || undefined}>
      {talk && (
        <header className="gussa-doorhead">
          <p className="text-[0.98rem] leading-snug text-white/80">You&apos;ve left the room. They don&apos;t know you can hear.</p>
          <button type="button" onClick={onClose} aria-label="Leave the Gussa Test" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"><CloseIcon /></button>
        </header>
      )}
      <Scene talking={cap ? (cap.who as "meera" | "arvind") : null} open={done ? 1 : talk ? (v.marks.length || v.shown.length ? 0.88 : 0.46) : 0.3} level={audioLevel} />
      {talk && (
          <div className="gussa-hear">
            <div className="min-h-[7.4rem] sm:min-h-[8.6rem]" aria-live="polite">
              {cap ? (
                <div key={cap.who}>
                  <p className={`text-[0.98rem] font-semibold ${cap.who === "meera" ? "text-accent" : "text-[#a9c8ff]"}`}>{NAMES[cap.who as "meera" | "arvind"]}</p>
                  <p className="mt-1 text-[1.4rem] font-semibold leading-[1.28] text-white sm:text-[1.7rem]"><Spoken text={cap.text} seconds={cap.seconds} k={cap.key} /></p>
                </div>
              ) : v.waitingScore ? <p className="text-[1.25rem] text-white/85">They&apos;re writing your score…</p>
              : v.retry ? (
                <div>
                  <p className="text-[1.25rem] text-white">The door closed before you could hear them.</p>
                  <button type="button" onClick={call.again} className="mt-4 inline-flex min-h-12 items-center rounded-[10px] bg-white px-5 font-semibold text-ink">Listen again</button>
                </div>
              ) : null}
            </div>
            <div ref={paper} className="gussa-slip" tabIndex={0} aria-label="What you said, with their notes">
              {v.turns.map((t, i) => {
                if (t.who !== "you") return null;
                const marks = v.marks.map((m, n) => ({ m, i: n })).filter((x) => x.m.turn === i);
                return (
                  <div key={i} data-marks={marks.map((x) => x.i).join(" ")} className="border-b border-line py-3.5 last:border-0">
                    <Marked turn={t} marks={marks} shown={(n) => v.shown.includes(n)} />
                  </div>
                );
              })}
            </div>
            {!v.retry && <button type="button" onClick={call.skip} disabled={v.waitingScore} className="mt-3 min-h-11 self-start font-semibold text-white/80 underline decoration-white/30 underline-offset-4 hover:text-white disabled:opacity-0">Skip to my score</button>}
          </div>
      )}
    </div>
  );
}
