"use client";

import { useEffect, useRef, useState } from "react";
import { reportProblem } from "@/lib/client/report-problem";
import FinishPanel from "./finish-panel";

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
  const firstUnanswered = questions.findIndex((q) => !initialAnswers[q.id]);
  const [index, setIndex] = useState(Math.max(0, firstUnanswered));
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [busy, setBusy] = useState(false);
  // "resume": every answer was already saved when the page opened, so only the scoring is left.
  const [finishing, setFinishing] = useState<false | "now" | "resume">(firstUnanswered === -1 && questions.length > 0 ? "resume" : false);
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
        setFinishing("now");
        setBusy(false);
        return;
      }
      setIndex((i) => i + 1);
    } catch (e) {
      // fetch throws a TypeError when no reply came back at all.
      const noReply = e instanceof TypeError;
      if (noReply) reportProblem(interviewId, "no_response");
      setError(noReply ? "We couldn't reach the site. Check your connection and try again." : (e as Error).message);
    }
    setBusy(false);
  }

  if (finishing) {
    return (
      <FinishPanel
        interviewId={interviewId}
        detail="every answer"
        autoStart={finishing === "now"}
        onBack={() => {
          setFinishing(false);
          setIndex(finishing === "now" ? questions.length - 1 : 0);
        }}
        backLabel="Read my answers again"
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-baseline justify-between gap-4 text-sm text-muted">
        <span>Interview · {role}</span>
        <span className="shrink-0">
          Question {index + 1} of {questions.length}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-brand transition-all" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
      </div>

      <div className="card space-y-4">
        <p className="text-xs font-semibold text-brand first-letter:uppercase">{q.type.replace("_", " ")}</p>
        <h1 id="question" className="text-xl font-semibold !leading-snug" style={{ letterSpacing: "-0.01em" }}>{q.question}</h1>
        <textarea
          key={q.id}
          aria-labelledby="question"
          maxLength={6000}
          className="input min-h-48 resize-y"
          placeholder="Type your answer as you would say it in the interview…"
          value={answers[q.id] || ""}
          onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
        />
        <div className="flex items-center justify-between text-xs text-muted">
          <span>{(answers[q.id] || "").trim().split(/\s+/).filter(Boolean).length} words</span>
          <span>Tip: what happened, what you did, what changed</span>
        </div>
        {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        <div className="flex justify-between gap-3">
          <button
            className="btn-ghost"
            disabled={busy || index === 0}
            onClick={() => setIndex((i) => i - 1)}
          >
            Back
          </button>
          <button className="btn-primary" disabled={busy} onClick={next}>
            {busy ? "Saving…" : isLast ? "Finish and get my score" : "Next question"}
          </button>
        </div>
      </div>
    </div>
  );
}
