"use client";

import { useEffect, useRef, useState } from "react";

type Q = { id: string; section: string; q: string; options: string[] };

export default function AptitudeRunner({ token, questions, minutes, startedAt, nextHref }: { token: string; questions: Q[]; minutes: number; startedAt: string | null; nextHref?: string | null }) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const endAt = useRef(0);
  const [left, setLeft] = useState(minutes * 60);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const sent = useRef(false);

  useEffect(() => {
    // The clock continues from when the test was started, even after a page refresh.
    const start = startedAt ? new Date(startedAt).getTime() : Date.now();
    endAt.current = start + minutes * 60000;
    const tick = () => setLeft(Math.max(0, Math.round((endAt.current - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [minutes, startedAt]);

  useEffect(() => {
    if (left <= 0 && !sent.current && !done) void submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  async function submit() {
    if (sent.current) return;
    sent.current = true;
    setSubmitting(true);
    setError("");
    const res = await fetch(`/api/assessments/${token}/submit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers }) });
    const json = await res.json().catch(() => ({}));
    setSubmitting(false);
    if (!res.ok) {
      sent.current = false;
      return setError(json.error || "Something went wrong. Please press Submit again.");
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="card space-y-2 text-center">
        <h2 className="font-serif text-2xl font-bold">Thank you, your test is submitted</h2>
        <p className="text-muted">{nextHref ? "The employer has asked for one more test." : "The employer will review your result and be in touch about next steps."}</p>
        {nextHref && <a href={nextHref} className="btn-primary inline-block">Start the next test</a>}
      </div>
    );
  }
  const q = questions[i];
  const answered = Object.values(answers).filter((a) => a !== null && a !== undefined).length;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Question {i + 1} of {questions.length} · {q.section}</span>
        <span className={left < 120 ? "font-semibold text-red-600" : ""}>{mm}:{ss}</span>
      </div>
      <div className="h-1 rounded-full bg-line"><div className="h-full rounded-full bg-brand" style={{ width: `${(answered / questions.length) * 100}%` }} /></div>
      <p className="font-medium">{q.q}</p>
      <div className="space-y-2">
        {q.options.map((o, k) => (
          <label key={k} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${answers[q.id] === k ? "border-brand bg-brand/5" : "border-line"}`}>
            <input type="radio" name={q.id} className="mt-1 accent-[#4f46e5]" checked={answers[q.id] === k} onChange={() => setAnswers({ ...answers, [q.id]: k })} />
            <span>{o}</span>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button className="btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
          {i + 1 < questions.length && <button className="btn-ghost" onClick={() => setI(i + 1)}>Next</button>}
        </div>
        {i + 1 === questions.length && (
          <button className="btn-primary" disabled={submitting} onClick={() => void submit()}>
            {submitting ? "Submitting…" : answered < questions.length ? `Submit (${questions.length - answered} unanswered)` : "Submit test"}
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
