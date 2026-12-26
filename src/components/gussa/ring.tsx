"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import ScribbleLine from "./scribble-line";
import { CALLERS, SEEDS, type CallerId, type GussaLang } from "@/lib/gussa/shared";
import { GussaAudio } from "@/lib/client/gussa-audio";
import "./gussa.css";

const CallRoom = dynamic(() => import("./call-room"), { ssr: false });

export type Rival = { score: number; final: number; code: string };
type Props = {
  caller?: CallerId;
  lang?: GussaLang;
  rival?: Rival;
  /** "hero": the homepage, a strip on phones and a sheet on wide screens. "page": its own page. */
  where: "hero" | "page";
};

export function PhoneIcon({ className = "h-5 w-5", down = false }: { className?: string; down?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} ${down ? "rotate-[135deg]" : ""}`} fill="currentColor" aria-hidden="true">
      <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
    </svg>
  );
}

export function LangPick({ lang, onPick, dark = false }: { lang: GussaLang; onPick: (l: GussaLang) => void; dark?: boolean }) {
  return (
    <div className={`inline-flex rounded-full border p-[3px] text-sm font-semibold ${dark ? "border-white/25" : "border-ink/20"}`} role="group" aria-label="Language of the call">
      {(["hinglish", "english"] as const).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => onPick(l)} className={`min-h-9 rounded-full px-3.5 transition-colors ${lang === l ? (dark ? "bg-white text-ink" : "bg-ink text-white") : dark ? "text-white/75 hover:text-white" : "text-ink/70 hover:text-ink"}`}>
          {l === "hinglish" ? "Hinglish" : "English"}
        </button>
      ))}
    </div>
  );
}

/** The ringing phone. Silent until it is picked up: browsers and good manners both say so. */
export default function Ring({ caller = "verma", lang: firstLang = "hinglish", rival, where }: Props) {
  const [who, setWho] = useState<CallerId>(caller);
  const [lang, setLang] = useState<GussaLang>(firstLang);
  const [missed, setMissed] = useState(false);
  const [call, setCall] = useState<{ key: number; audio: GussaAudio; from: DOMRect | null } | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const c = CALLERS[who];

  // Have the call screen ready before anyone taps, once the page has settled.
  useEffect(() => {
    const t = setTimeout(() => { void import("./call-room"); }, 1800);
    return () => clearTimeout(t);
  }, []);

  const pickUp = useCallback((id: CallerId = who, l: GussaLang = lang) => {
    const box = [sheet.current, strip.current].find((e) => e && e.offsetParent !== null);
    const audio = new GussaAudio();
    audio.unlock(); // inside the tap, or the browser keeps it silent
    audio.blip("pick");
    setMissed(false);
    setWho(id);
    setLang(l);
    setCall({ key: Date.now(), audio, from: box?.getBoundingClientRect() || null });
  }, [who, lang]);

  const ringing = !missed && !call;

  return (
    <>
      {where === "hero" && (
        <div ref={strip} className={`gussa-strip lg:hidden ${ringing ? "is-ringing" : ""}`}>
          <button type="button" onClick={() => pickUp()} className="flex w-full items-center gap-3 rounded-[14px] border border-ink/15 bg-surface p-3 text-left shadow-[0_18px_40px_-26px_rgba(20,33,61,0.6)]">
            <ScribbleLine temper={c.start} seed={SEEDS[who]} pen={1.7} paused={Boolean(call)} className="h-14 w-[4.6rem] shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold leading-tight">{c.name} is calling</span>
              <span className="block text-[0.95rem] leading-snug text-muted">{who === "sneha" ? "She's upset. Can you calm her down?" : `He's ${c.mood.toLowerCase()}. Can you calm him down?`}</span>
            </span>
            <span className="gussa-pick grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-white"><PhoneIcon /></span>
            <span className="sr-only">Pick up the practice call</span>
          </button>
        </div>
      )}

      <div ref={sheet} className={`gussa-sheet relative ${where === "hero" ? "hidden lg:block" : ""} ${ringing ? "is-ringing" : ""}`}>
        <div className="gussa-shake relative rounded-[6px] border border-ink/15 bg-surface shadow-[0_1px_0_rgba(20,33,61,0.06),0_30px_60px_-36px_rgba(20,33,61,0.45)]">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3 text-[0.95rem] text-muted sm:px-7">
            <span role="status">{missed ? "Missed call" : "Incoming call"}</span>
            <LangPick lang={lang} onPick={setLang} />
          </div>
          <div className="px-5 pb-6 pt-2 sm:px-7 sm:pb-7">
            <ScribbleLine temper={missed ? 97 : c.start} seed={SEEDS[who]} pen={2.6} paused={Boolean(call)} className={`${where === "page" ? "h-40" : "h-[13.5rem]"} w-full sm:h-[15rem]`} />
            <p className="display mt-1 text-[2.5rem] leading-none sm:text-[2.9rem]">{c.name}</p>
            <p className="mt-2 text-[1.08rem] text-ink/85">{c.reason}</p>
            <div className="mt-5 flex items-center gap-6">
                {!missed && where === "hero" && <button type="button" onClick={() => setMissed(true)} className="min-h-11 font-semibold text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink">Not now</button>}
                <button type="button" onClick={() => pickUp()} className="gussa-pick inline-flex min-h-14 flex-1 items-center justify-center gap-2.5 rounded-full bg-brand px-7 text-[1.08rem] font-semibold text-white transition-colors hover:bg-brand-dark">
                  <PhoneIcon />{missed ? `Call ${who === "sneha" ? "her" : "him"} back` : "Pick up"}
                </button>
            </div>
          </div>
        </div>
        <p className="hand absolute -top-7 right-4 rotate-[2deg] text-[1.15rem] text-pen sm:right-8" aria-hidden="true">{missed ? `now ${who === "sneha" ? "she" : "he"}'s angrier` : c.waited}</p>
      </div>

      {call && (
        <CallRoom
          key={call.key}
          caller={who}
          lang={lang}
          rival={rival}
          audio={call.audio}
          from={call.from}
          onClose={() => setCall(null)}
          onAgain={(id, l) => { call.audio.close(); pickUp(id, l); }}
        />
      )}
    </>
  );
}
