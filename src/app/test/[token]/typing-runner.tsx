"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AssessmentResult, { type AssessmentResultData } from "@/components/assessment-result";

// Typing test: type the passage shown. Copy and paste are blocked; the timer runs from when the test started
// (it survives a page refresh) and the test submits itself when time is up. Scoring happens on the server.
export default function TypingRunner({ token, text, minutes, startedAt, self, nextHref }: { token: string; text: string; minutes: number; startedAt: string | null; self: boolean; nextHref?: string | null }) {
  const [typed, setTyped] = useState("");
  const [left, setLeft] = useState(minutes * 60);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AssessmentResultData | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const sent = useRef(false);
  const endAt = useRef(0);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const start = startedAt ? new Date(startedAt).getTime() : Date.now();
    endAt.current = start + minutes * 60000;
    const tick = () => setLeft(Math.max(0, Math.round((endAt.current - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 500);
    box.current?.focus();
    return () => clearInterval(t);
  }, [minutes, startedAt]);

  useEffect(() => {
    if (left <= 0 && !sent.current && !done) void submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  // Word-by-word view of the passage: done words are green or red, the current word is underlined.
  const words = useMemo(() => text.split(" "), [text]);
  const typedWords = typed.replace(/\s+/g, " ").trimStart().split(" ");
  const current = Math.max(0, typedWords.length - 1);
  const windowStart = Math.max(0, current - 20);
  const shown = words.slice(windowStart, windowStart + 70);

  async function submit() {
    if (sent.current) return;
    sent.current = true;
    setSubmitting(true);
    setError("");
    const res = await fetch(`/api/assessments/${token}/submit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: { typed } }) });
    const json = await res.json().catch(() => ({}));
    setSubmitting(false);
    if (!res.ok) {
      sent.current = false;
      return setError(json.error || "Something went wrong. Please press Submit again.");
    }
    if (json.result) setResult(json.result as AssessmentResultData);
    setDone(true);
  }

  if (done) {
    return result ? (
      <div className="card space-y-4">
        <h2 className="font-serif text-2xl font-bold">Your typing result</h2>
        <AssessmentResult result={result} />
        <a href="/tests" className="btn-ghost">Back to tests</a>
      </div>
    ) : (
      <div className="card space-y-2 text-center">
        <h2 className="font-serif text-2xl font-bold">Thank you, your test is submitted</h2>
        <p className="text-muted">{self ? "Your result is on the Tests page." : nextHref ? "The employer has asked for one more test." : "The employer will review your result and be in touch about next steps."}</p>
        {nextHref && <a href={nextHref} className="btn-primary inline-block">Start the next test</a>}
      </div>
    );
  }

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const block = (e: React.SyntheticEvent) => {
    e.preventDefault();
    setWarning("Copy and paste are switched off for this test. Please type the text.");
  };

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">Type the text below exactly as written.</p>
        <span className={`rounded-full px-3 py-1 font-mono text-sm font-bold ${left <= 15 ? "bg-red-50 text-red-600" : "bg-deep"}`} aria-live="polite">{mm}:{ss}</span>
      </div>
      <p className="select-none rounded-2xl bg-deep p-4 font-mono text-[15px] leading-7" onCopy={block} aria-label="Text to type">
        {shown.map((w, i) => {
          const idx = windowStart + i;
          const t = typedWords[idx];
          const doneWord = idx < current;
          const cls = doneWord ? (t === w ? "text-emerald-700" : "text-red-600 line-through decoration-red-400") : idx === current ? "underline decoration-brand decoration-2 underline-offset-4 font-semibold" : "text-ink/70";
          return <span key={idx} className={cls}>{w} </span>;
        })}
      </p>
      <textarea
        ref={box}
        className="input min-h-32 font-mono"
        value={typed}
        onChange={(e) => setTyped(e.target.value.slice(0, 8000))}
        onPaste={block}
        onDrop={block}
        onCopy={block}
        onCut={block}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        disabled={submitting || left <= 0}
        placeholder="Start typing here…"
        aria-label="Your typing"
      />
      {warning && <p className="text-xs text-amber-700">{warning}</p>}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">{typedWords.filter(Boolean).length} words typed</p>
        <button className="btn-primary" disabled={submitting} onClick={() => { if (confirm("Submit now? You can't continue after submitting.")) void submit(); }}>{submitting ? "Submitting…" : "Submit"}</button>
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
