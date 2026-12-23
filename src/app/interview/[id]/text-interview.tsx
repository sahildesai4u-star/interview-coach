"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reportProblem } from "@/lib/client/report-problem";

type Q = { id: string; type: string; question: string };

export default function TextInterview({
  interviewId,
  role,
  questions,
  initialAnswers,
}: {
  interviewId: string;
  role: string;
  questions: Q[];
  initialAnswers: Record<string, string>;
}) {
  const router = useRouter();
  const firstUnanswered = Math.max(0, questions.findIndex((q) => !initialAnswers[q.id]));
  const [index, setIndex] = useState(firstUnanswered);
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [busy, setBusy] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState("");
  const startedAt = useRef(Date.now());

  const q = questions[index];
  const isLast = index === questions.length - 1;

  useEffect(() => {
    startedAt.current = Date.now();
  }, [index]);

  async function save() {
    const text = answers[q.id] || "";
    const res = await fetch(`/api/interview/${interviewId}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: q.id, text, seconds: (Date.now() - startedAt.current) / 1000 }),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Couldn't save.");
  }

  async function next() {
    setBusy(true);
    setError("");
    try {
      await save();
      if (isLast) {
        setFinishing(true);
        const res = await fetch(`/api/interview/${interviewId}/finish`, { method: "POST" });
        if (res.status === 504) reportProblem(interviewId, "no_response");
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Couldn't finish.");
        router.push(`/results/${interviewId}`);
        return;
      }
      setIndex((i) => i + 1);
    } catch (e) {
      // fetch throws a TypeError when no reply came back at all.
      const noReply = e instanceof TypeError;
      if (noReply) reportProblem(interviewId, "no_response");
      setError(noReply ? "We couldn't reach the site. Check your connection and try again." : (e as Error).message);
      setFinishing(false);
    }
    setBusy(false);
  }

  if (finishing) {
    return (
      <div className="card mx-auto max-w-xl text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />
        <h2 className="font-serif text-xl font-bold">Scoring your interview…</h2>
        <p className="mt-1 text-sm text-muted">Your coach is reviewing every answer. This takes about 30 seconds.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Interview · {role}</span>
        <span>
          Question {index + 1} of {questions.length}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-brand transition-all" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
      </div>

      <div className="card space-y-4">
        <p className="text-xs font-semibold text-brand">{q.type.replace("_", " ")}</p>
        <h2 className="text-lg font-semibold leading-snug">{q.question}</h2>
        <textarea
          className="input min-h-48 resize-y"
          placeholder="Type your answer as you would say it in the interview…"
          value={answers[q.id] || ""}
          onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
        />
        <div className="flex items-center justify-between text-xs text-muted">
          <span>{(answers[q.id] || "").trim().split(/\s+/).filter(Boolean).length} words</span>
          <span>Tip: use Situation → Task → Action → Result</span>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-between gap-3">
          <button
            className="btn-ghost"
            disabled={busy || index === 0}
            onClick={() => setIndex((i) => i - 1)}
          >
            Back
          </button>
          <button className="btn-primary" disabled={busy} onClick={next}>
            {isLast ? "Finish & get my score" : "Next question"}
          </button>
        </div>
      </div>
    </div>
  );
}
