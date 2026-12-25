"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CALLERS, MAX_REPLY_CHARS, moodWord, type CallerId, type GussaLang } from "@/lib/gussa/shared";
import type { GussaAudio } from "@/lib/client/gussa-audio";
import { isAndroid } from "@/lib/client/gussa-listen";
import { heatColor } from "@/lib/gussa/scribble";
import { CloseIcon, KeysIcon, MicIcon, Spoken } from "./bits";
import { PhoneIcon, type Rival } from "./ring";
import ScribbleLine from "./scribble-line";
import type { Call } from "./use-call";

const OVER: Record<string, (n: string) => string> = {
  settled: (n) => `${n} said bye. You did it.`,
  hungup: (n) => `${n} hung up on you.`,
  turns: () => "Time's up on this call.",
  you: () => "You ended the call.",
};

function Clock({ from, run }: { from: number; run: boolean }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!from || !run) return;
    const tick = () => setNow(Math.floor((Date.now() - from) / 1000));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [from, run]);
  return <span className="tabular-nums" aria-hidden="true">{Math.floor(now / 60)}:{String(now % 60).padStart(2, "0")}</span>;
}

/** Calm at one end, boiling at the other, with a mark left at every place he has been. */
function Ruler({ call, start }: { call: Call; start: number }) {
  const { temper, moves } = call.v;
  const last = moves.at(-1);
  return (
    <div className="gussa-ruler" style={{ ["--t" as string]: temper, ["--c" as string]: heatColor(temper / 100) }}>
      <div className="relative mx-3 h-9">
        <div className="gussa-ticks absolute inset-x-0 bottom-0 h-4" />
        {[start, ...moves.slice(0, -1).map((m) => m.temper)].map((t, i) => <span key={i} className="absolute bottom-0 h-4 w-[2px] -translate-x-1/2 bg-pen/35" style={{ left: `${t}%` }} />)}
        <span className="gussa-needle"><b className="tabular-nums">{temper}</b></span>
      </div>
      <div className="mt-1.5 flex justify-between px-1 text-sm text-muted"><span>Calm</span><span>Boiling</span></div>
      <p key={moves.length} className={`gussa-why hand min-h-7 text-center text-[1.2rem] ${last && last.by < 0 ? "text-brand" : "text-pen"}`} aria-live="polite">
        {last ? <><b className="font-bold">{last.by > 0 ? `+${last.by}` : last.by < 0 ? `−${Math.abs(last.by)}` : "no change"}</b>{last.why ? ` ${last.why}` : ""}</> : null}
      </p>
      <span className="sr-only" aria-live="polite">{`Temper ${temper} out of 100, ${moodWord(temper)}`}</span>
    </div>
  );
}

function Desk({ notes, open }: { notes: string[]; open: boolean }) {
  return (
    <details className="gussa-desk" open={open || undefined}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold">
        Your desk notes
        <svg viewBox="0 0 20 20" className="h-4 w-4 transition-transform" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 8l5 5 5-5" /></svg>
      </summary>
      <ul className="space-y-1.5 pb-3 text-[0.98rem] leading-snug text-ink/85">
        {notes.map((n) => <li key={n} className="flex gap-2.5"><span aria-hidden="true" className="mt-[0.55em] h-[3px] w-2.5 shrink-0 bg-ink/35" />{n}</li>)}
      </ul>
    </details>
  );
}

export default function CallView({ call, caller, lang, audio, rival, onClose }: { call: Call; caller: CallerId; lang: GussaLang; audio: GussaAudio; rival?: Rival; onClose: () => void }) {
  const { v } = call;
  const c = CALLERS[caller];
  const mine = v.turns.filter((t) => t.who === "you");
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const over = v.stage === "over";
  const stopped = v.stage === "stopped" || v.stage === "care";
  const { pulse } = call;
  const level = useCallback(() => (v.stage === "listen" ? pulse() * 0.25 : audio.level()), [audio, pulse, v.stage]);

  useEffect(() => {
    if (v.stage === "type") { const d = call.draft(); if (d) setText(d); area.current?.focus(); }
    if (v.stage === "you") main.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.stage]);

  // The ring around the microphone breathes with the visitor's words.
  useEffect(() => {
    if (v.stage !== "listen") return;
    let id = 0;
    const f = () => { id = requestAnimationFrame(f); ring.current?.style.setProperty("--pulse", pulse().toFixed(3)); };
    id = requestAnimationFrame(f);
    const el = ring.current;
    return () => { cancelAnimationFrame(id); el?.style.setProperty("--pulse", "0"); };
  }, [pulse, v.stage]);

  const submit = () => { const t = text.trim(); if (!t) return; setText(""); call.sendTyped(t); };
  const speakable = v.mic === "ask" || v.mic === "on" || v.mic === "blocked";
  const him = v.caption?.who === "them" ? v.caption : null;
  const hint =
    v.notice ? v.notice
    : v.stage === "listen" ? (v.said ? "Stop talking and it goes to him by itself." : "Listening. Go ahead.")
    : v.stage === "you" ? (v.mic === "ask" ? "Your voice isn't recorded. Your browser turns it into words." : "Your turn.")
    : v.stage === "wait" ? `${c.name} is thinking…`
    : "";
  const hintText = c.id === "sneha" ? hint.replace("to him", "to her") : hint;

  return (
    <div className={`gussa-call ${over ? "is-leaving" : ""}`} style={{ ["--heat" as string]: v.temper / 100, ["--mood" as string]: v.temper }}>
      <header className="flex items-center justify-between gap-3 px-4 pt-3 sm:px-8 sm:pt-5">
        <div className="min-w-0">
          <p className="truncate text-xl font-bold leading-tight">{c.name}</p>
          <p className="text-[0.95rem] text-muted"><Clock from={v.began} run={!over && !stopped} /> on the line{v.left < 3 && !over && !stopped ? `, ${v.left === 0 ? "last words" : v.left === 1 ? "one reply left" : `${v.left} replies left`}` : ""}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Leave the Gussa Test" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink/70 hover:bg-ink/5 hover:text-ink"><CloseIcon /></button>
      </header>

      <div className="gussa-body">
        <section className="flex min-h-0 flex-col">
          <ScribbleLine temper={v.temper} level={level} seed={c.id === "verma" ? 2 : c.id === "sneha" ? 5 : 9} pen={3} className="h-[clamp(7.5rem,27dvh,19rem)] w-full" />
          <Ruler call={call} start={c.start} />

          <div className="mt-2 min-h-[8.4rem] px-1 sm:min-h-[9rem]" aria-live="polite">
            {over ? (
              <p className="gussa-shout" style={{ ["--t" as string]: 72 }}>{(OVER[v.ending || "you"] || OVER.you)(c.name)}</p>
            ) : stopped ? null : him ? (
              <p className={`gussa-shout ${him.text.length > 78 ? "is-long" : ""}`}><Spoken text={him.text} seconds={him.seconds} k={him.key} /></p>
            ) : null}
            {(v.stage === "listen" || v.stage === "wait") && v.said && <p className="mt-3 border-l-[3px] border-brand pl-3 text-[1.08rem] leading-snug text-ink/85"><span className="sr-only">You: </span>{v.said}</p>}
          </div>

          {v.stage === "stopped" && (
            <div className="mt-2">
              <p className="text-xl font-semibold leading-snug">{v.notice}</p>
              <button type="button" onClick={onClose} className="btn-primary mt-5">Go back</button>
            </div>
          )}
          {v.stage === "care" && (
            <div className="mt-2 max-w-[36rem] space-y-3 text-[1.08rem] leading-relaxed">
              <p className="text-2xl font-bold leading-tight">Let&apos;s stop the game here.</p>
              <p>You said something that sounded serious. If things feel heavy right now, please talk to someone today. In India you can call Tele-MANAS on <a className="font-semibold underline" href="tel:14416">14416</a>, free, any time, in many languages. If someone is in danger, call <a className="font-semibold underline" href="tel:112">112</a>.</p>
              <p className="text-muted">Nothing you said here is saved or scored.</p>
              <button type="button" onClick={onClose} className="btn-ghost">Close</button>
            </div>
          )}
        </section>

        {!stopped && (
          <aside className="gussa-side">
            <Desk notes={c.desk[lang]} open={mine.length === 0} />
            {rival && <p className="mt-3 text-[0.98rem] text-muted">To beat: <b className="text-ink">{rival.score}</b>, with {c.name} down to {rival.final}.</p>}
            {v.turns.length > 1 && (
              <ol className="gussa-log mt-5 hidden space-y-2.5 text-[0.95rem] lg:block" aria-label="The call so far">
                {v.turns.map((t, i) => <li key={i} className={t.who === "you" ? "border-l-[3px] border-brand pl-3 text-ink" : "pl-[15px] text-muted"}>{t.text}</li>)}
              </ol>
            )}
          </aside>
        )}
      </div>

      {!over && !stopped && (
        <footer className="gussa-controls">
          <p className="mx-auto grid min-h-[2.9rem] max-w-[34rem] content-end px-4 text-center text-[0.98rem] leading-snug text-muted" role="status">{hintText}</p>
          {v.stage === "type" ? (
            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mx-auto mt-2 w-full max-w-[44rem] px-4">
              {v.mic === "inapp" && mine.length === 0 && (
                <p className="mb-2 rounded-[10px] bg-accent/70 px-3.5 py-2.5 text-[0.98rem] leading-snug">
                  To talk instead of typing, open this page in {isAndroid() ? "Chrome" : "Safari"}.{" "}
                  {isAndroid() ? <a className="font-semibold underline underline-offset-4" href={`intent://${window.location.host}${window.location.pathname}#Intent;scheme=https;package=com.android.chrome;end`}>Open in Chrome</a> : <>Tap the menu at the top and pick <b>Open in browser</b>.</>}
                </p>
              )}
              <label htmlFor="gussa-say" className="sr-only">What do you say to {c.name}?</label>
              <div className="flex items-end gap-2">
                <textarea id="gussa-say" ref={area} value={text} maxLength={MAX_REPLY_CHARS} rows={2} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} placeholder={lang === "hinglish" ? "Aap kya kahenge?" : "What do you say?"} className="input min-h-[3.4rem] flex-1 resize-none !text-[1.05rem]" />
                <button type="submit" disabled={!text.trim()} className="btn-primary min-h-[3.4rem]">Say it</button>
              </div>
              <div className="mt-2 flex justify-between">
                {speakable ? <button type="button" onClick={call.speakUp} className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-ink/25 underline-offset-4"><MicIcon className="h-5 w-5" />Speak instead</button> : <span />}
                <button type="button" onClick={call.hangUp} className="inline-flex min-h-11 items-center gap-2 font-semibold text-pen"><PhoneIcon down className="h-5 w-5" />Hang up</button>
              </div>
            </form>
          ) : (
            <div className="mx-auto mt-2 grid w-full max-w-[26rem] grid-cols-3 items-center px-4">
              <button type="button" onClick={call.typeInstead} disabled={v.stage === "wait"} className="gussa-small justify-self-start"><span><KeysIcon /></span>Type</button>
              <button
                type="button"
                ref={main}
                onClick={v.stage === "listen" ? call.sendNow : speakable ? call.speakUp : call.typeInstead}
                disabled={v.stage === "wait" || (v.stage === "listen" && !v.said)}
                className={`gussa-mic justify-self-center ${v.stage === "listen" ? "is-live" : ""}`}
              >
                <span ref={ring}>
                  <svg viewBox="0 0 96 96" className="gussa-ringline" aria-hidden="true"><circle cx="48" cy="48" r="45" pathLength={100} style={{ strokeDashoffset: v.stage === "listen" && v.said ? 100 - v.closing * 100 : 100 }} /></svg>
                  {v.stage === "listen" && v.said ? <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg> : <MicIcon className="h-8 w-8" />}
                </span>
                {v.stage === "listen" ? (v.said ? "Send now" : "Listening") : v.stage === "them" ? "Interrupt" : "Speak"}
              </button>
              <button type="button" onClick={call.hangUp} className="gussa-small is-red justify-self-end"><span><PhoneIcon down className="h-6 w-6" /></span>Hang up</button>
            </div>
          )}
        </footer>
      )}
    </div>
  );
}
