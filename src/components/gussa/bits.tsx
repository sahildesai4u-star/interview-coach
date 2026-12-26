"use client";

import type { Mark, Turn } from "@/lib/gussa/shared";

export function CloseIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>;
}
export function MicIcon({ className = "h-7 w-7" }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.2" /></svg>;
}
export function KeysIcon() {
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12.5" rx="2.5" /><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M8 14.5h8" /></svg>;
}

/** Words that light up in time with the voice. People who use a screen reader get the plain sentence once instead. */
export function Spoken({ text, seconds, k, className = "" }: { text: string; seconds: number; k: number; className?: string }) {
  const words = text.split(" ");
  const total = words.reduce((n, w) => n + w.length + 2, 0);
  let at = 0;
  return (
    <span key={k} className={`gussa-spoken ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => {
          const d = (at / total) * Math.max(0.4, seconds - 0.15);
          at += w.length + 2;
          return <span key={i} style={{ animationDelay: `${d.toFixed(2)}s` }}>{w}{i < words.length - 1 ? " " : ""}</span>;
        })}
      </span>
    </span>
  );
}

/** One thing the caller said, with the interviewers' pen on it. */
export function Marked({ turn, marks, shown }: { turn: Turn; marks: { m: Mark; i: number }[]; shown: (i: number) => boolean }) {
  const placed = marks.map((x) => ({ ...x, at: x.m.quote ? turn.text.indexOf(x.m.quote) : -1 })).sort((a, b) => a.at - b.at);
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const { m, i, at: from } of placed) {
    if (from < at) continue; // no quote, or it overlaps the one before
    out.push(turn.text.slice(at, from));
    out.push(<mark key={i} className={`gussa-mark ${m.kind === "good" ? "is-good" : "is-fix"} ${shown(i) ? "is-on" : ""}`}>{m.quote}</mark>);
    at = from + m.quote.length;
  }
  out.push(turn.text.slice(at));
  return (
    <>
      <p className="text-[1.02rem] leading-[1.7] text-ink">{out}</p>
      {placed.map(({ m, i }) => (
        <p key={i} className={`gussa-note hand text-[1.08rem] ${m.kind === "good" ? "text-brand" : "text-pen"} ${shown(i) ? "is-on" : ""}`}>
          <span className="sr-only">{m.kind === "good" ? "Good: " : "To fix: "}</span>{m.note}
        </p>
      ))}
    </>
  );
}
