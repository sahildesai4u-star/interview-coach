"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CALLERS, CALLER_IDS, SEEDS, SKILLS, type CallerId, type GussaLang, type GussaResult } from "@/lib/gussa/shared";
import type { GussaAudio } from "@/lib/client/gussa-audio";
import { CloseIcon, Marked } from "./bits";
import { PhoneIcon, type Rival } from "./ring";
import ScribbleLine from "./scribble-line";
import ShareCall from "./share-call";
import type { CallView } from "./use-call";

/** Counts up while the stamp comes down. */
function useCount(to: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(to); return; }
    let id = 0;
    const t0 = performance.now() + 500;
    const f = (t: number) => {
      const x = Math.max(0, Math.min(1, (t - t0) / 900));
      setN(Math.round(to * (1 - Math.pow(1 - x, 3))));
      if (x < 1) id = requestAnimationFrame(f);
    };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [to]);
  return n;
}

export default function SheetView({ view, result: r, caller, lang, rival, audio, onClose, onAgain }: { view: CallView; result: GussaResult; caller: CallerId; lang: GussaLang; rival?: Rival; audio: GussaAudio; onClose: () => void; onAgain: (c: CallerId, l: GussaLang) => void }) {
  const c = CALLERS[caller];
  const n = useCount(r.score);
  const top = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    top.current?.focus({ preventScroll: true });
    const t = setTimeout(() => audio.blip("stamp"), 620);
    return () => clearTimeout(t);
  }, [audio]);
  const beat = rival ? r.score - rival.score : 0;
  const green = r.score >= 70;

  return (
    <div className="gussa-sheetview">
      <div className="mx-auto w-full max-w-[66rem] px-4 pb-16 pt-3 sm:px-8 sm:pt-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[0.98rem] text-muted">The Gussa Test</p>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full text-ink/70 hover:bg-ink/5 hover:text-ink"><CloseIcon /></button>
        </div>

        <section className="mt-2 grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <div className="flex items-center gap-6">
              <div className={`gussa-stamp shrink-0 ${green ? "border-brand text-brand" : "border-pen text-pen"}`}>
                <span className="leading-none"><span className="block text-[2.7rem] font-bold tabular-nums" style={{ fontStretch: "118%" }} aria-hidden="true">{n}</span><span className="block text-[0.82rem] font-semibold" aria-hidden="true">out of 100</span><span className="sr-only">{`Your score: ${r.score} out of 100`}</span></span>
              </div>
              <div>
                <h2 ref={top} tabIndex={-1} className="text-[2.1rem] font-bold leading-[1.02] outline-none sm:text-[2.7rem]">{r.band}</h2>
                {rival && <p className="mt-2 text-[1.05rem] font-semibold">{beat > 0 ? `You beat ${rival.score} by ${beat}.` : beat === 0 ? `A tie at ${r.score}.` : `${rival.score} still stands. ${-beat} to go.`}</p>}
              </div>
            </div>
            <p className="mt-6 max-w-[36rem] text-[1.2rem] leading-relaxed">{r.verdict}</p>
          </div>
          <figure className="rounded-[6px] border border-ink/15 bg-surface px-4 pb-4 pt-3 sm:px-6">
            <div className="grid grid-cols-[1fr_auto_1.35fr] items-center gap-2">
              <div><ScribbleLine temper={r.start} seed={SEEDS[caller]} pen={2} still className="h-28 w-full" /><p className="text-center text-2xl font-bold tabular-nums">{r.start}</p></div>
              <span className="hand text-xl text-muted" aria-hidden="true">to</span>
              <div><ScribbleLine temper={r.final} seed={SEEDS[caller]} pen={2} still className="h-28 w-full" /><p className="text-center text-2xl font-bold tabular-nums">{r.final}</p></div>
            </div>
            <figcaption className="mt-2 text-center text-[0.98rem] text-muted">{c.name}&apos;s temper, before you and after {r.replies === 1 ? "one reply" : `${r.replies} replies`}</figcaption>
          </figure>
        </section>

        <section className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-8">
            {r.fix && <div><h3 className="text-xl font-bold">Do this next time</h3><p className="mt-2 text-[1.15rem] leading-relaxed"><span className="hl">{r.fix}</span></p></div>}
            {r.better && (
              <div>
                <h3 className="text-xl font-bold">This line could be stronger</h3>
                <p className="mt-2 text-[1.05rem] leading-relaxed text-muted">&ldquo;{r.better.said}&rdquo;</p>
                <p className="mt-3 border-l-[3px] border-brand pl-4 text-[1.15rem] leading-relaxed"><span className="hand mb-0.5 block text-[1.1rem] text-brand">try this</span>{r.better.try}</p>
              </div>
            )}
          </div>
          <div>
            <h3 className="text-xl font-bold">How you did</h3>
            <dl className="mt-3">
              {SKILLS.map((k, i) => (
                <div key={k.key} className="border-b border-ink/10 py-2.5 last:border-0">
                  <div className="flex items-baseline justify-between gap-4"><dt className="font-semibold">{k.label}</dt><dd className="font-bold tabular-nums">{r.skills[k.key]}</dd></div>
                  <div className="mt-1.5 h-[5px] bg-ink/10" aria-hidden="true"><div className={`gussa-bar h-full ${r.skills[k.key] >= 70 ? "bg-brand" : r.skills[k.key] >= 45 ? "bg-ink" : "bg-pen"}`} style={{ width: `${r.skills[k.key]}%`, animationDelay: `${0.5 + i * 0.08}s` }} /></div>
                  <p className="mt-1 text-sm text-muted">{k.hint}</p>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <ShareCall caller={caller} result={r} />

        <section className="mt-12 grid items-start gap-x-14 gap-y-8 border-t-2 border-ink pt-8 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <h3 className="text-[1.7rem] font-bold leading-tight sm:text-[2rem]">That was one call. The interview has six questions.</h3>
            <p className="mt-3 max-w-[34rem] text-[1.08rem] leading-relaxed text-muted">Answer two real questions for a customer support role and get each answer marked, free and without an account.</p>
            <Link href="/try?role=customer-support-executive" onClick={() => audio.close()} className="btn-primary mt-5 !px-6 !py-3 !text-base">Practise the interview free</Link>
          </div>
          <div>
            <h3 className="text-xl font-bold">More calls waiting</h3>
            <ul className="mt-3">
              {[...CALLER_IDS.filter((x) => x !== caller), caller].map((x) => (
                <li key={x} className="border-b border-ink/10 last:border-0">
                  <button type="button" onClick={() => onAgain(x, lang)} className="group flex w-full items-center gap-3 py-3 text-left">
                    <ScribbleLine temper={CALLERS[x].start} seed={SEEDS[x]} pen={1.4} still className="h-11 w-14 shrink-0" />
                    <span className="min-w-0 flex-1"><b className="block text-[1.08rem]">{x === caller ? `${CALLERS[x].name} again` : CALLERS[x].name}</b><span className="block text-[0.95rem] text-muted">{CALLERS[x].reason}</span></span>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-white transition-colors group-hover:bg-brand-dark"><PhoneIcon /></span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <details className="group mt-10 border-t border-ink/15 pt-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-xl font-bold">Your call, marked up<svg viewBox="0 0 20 20" className="h-5 w-5 transition-transform group-open:rotate-180" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 8l5 5 5-5" /></svg></summary>
          <ol className="mt-3 max-w-[44rem] space-y-4 rounded-[6px] border border-ink/15 bg-surface p-5 sm:p-7">
            {view.turns.map((t, i) => (
              <li key={i}>
                <p className="text-sm text-muted">{t.who === "you" ? "You" : c.name}</p>
                {t.who === "you" ? <Marked turn={t} marks={view.marks.map((m, x) => ({ m, i: x })).filter((x) => x.m.turn === i)} shown={() => true} /> : <p className="leading-relaxed text-muted">{t.text}</p>}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted">This is only on your screen. Close it and it&apos;s gone: Proveo keeps the score, not your words.</p>
        </details>
        <p className="mt-8 text-sm text-muted">{c.name}, Meera and Arvind are AI characters. Feedback is made by AI and can be wrong.</p>
      </div>
    </div>
  );
}
