"use client";

import { useEffect, useRef, useState } from "react";
import { LiveTranscriber, speak, speechSupported, stopSpeaking } from "@/lib/client/speech";
import { SPEAK_SECONDS, type EnglishItem } from "@/lib/assessments/english-content";
import AssessmentResult, { type AssessmentResultData } from "@/components/assessment-result";

const TITLES = { read: "Read aloud", repeat: "Listen and repeat", speak: "Speak" } as const;
const HELP = {
  read: "Read the sentence out loud, clearly, at a natural pace.",
  repeat: "Listen to the sentence, then say it back exactly as you heard it. The sentence is hidden.",
  speak: "Answer in your own words. Speak for 30 to 45 seconds.",
} as const;

export default function EnglishRunner({ token, items, nextHref }: { token: string; items: EnglishItem[]; nextHref?: string | null }) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<"ready" | "playing" | "recording" | "review">("ready");
  const [live, setLive] = useState("");
  const [heardOnce, setHeardOnce] = useState(false);
  const [plays, setPlays] = useState(0);
  const [left, setLeft] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ result: AssessmentResultData | null } | null>(null);
  const tr = useRef<LiveTranscriber | null>(null);
  const supported = typeof window === "undefined" ? true : speechSupported();

  const item = items[idx];
  const limit = item?.type === "speak" ? SPEAK_SECONDS : 30;

  useEffect(() => () => { stopSpeaking(); void tr.current?.stop(); }, []);

  // Countdown while recording; stops by itself at zero.
  useEffect(() => {
    if (phase !== "recording") return;
    setLeft(limit);
    const t = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [phase, limit]);
  useEffect(() => {
    if (phase === "recording" && left <= 0) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, phase]);

  function play() {
    if (plays >= 2) return;
    setPhase("playing");
    setPlays((n) => n + 1);
    speak(item.text, () => {
      setHeardOnce(true);
      setPhase("ready");
    });
  }

  function startRecording() {
    setError("");
    setLive("");
    const t = new LiveTranscriber("en-IN", setLive);
    tr.current = t;
    if (!t.start()) return setError("Your browser can't capture speech. Please open this link in Chrome.");
    setPhase("recording");
  }

  async function finish() {
    const t = tr.current;
    if (!t) return;
    tr.current = null;
    const text = (await t.stop()).trim();
    if (t.lastError === "not-allowed" || t.lastError === "service-not-allowed") {
      setPhase("ready");
      return setError("The microphone is blocked. Allow it in your browser's site settings, then try again.");
    }
    setLive(text);
    setPhase("review");
  }

  async function next(save: boolean) {
    const nextAnswers = save ? { ...answers, [item.id]: live } : answers;
    setAnswers(nextAnswers);
    setLive("");
    setPlays(0);
    setHeardOnce(false);
    setError("");
    if (idx + 1 < items.length) {
      setIdx(idx + 1);
      setPhase("ready");
    } else {
      await submit(nextAnswers);
    }
  }

  async function submit(a: Record<string, string>) {
    setSubmitting(true);
    setError("");
    const res = await fetch(`/api/assessments/${token}/submit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: a }) });
    const json = await res.json().catch(() => ({}));
    setSubmitting(false);
    if (!res.ok) return setError(json.error || "Something went wrong. Please press Submit again.");
    setDone({ result: json.result || null });
  }

  if (!supported) {
    return <p className="card text-sm">This test needs speech recognition. Please open this link in Chrome or Edge on your phone or laptop.</p>;
  }
  if (done) {
    return (
      <div className="card space-y-4">
        <h2 className="font-serif text-2xl font-bold">{done.result ? "Your English test result" : "Thank you, your test is submitted"}</h2>
        {done.result ? <AssessmentResult result={done.result} /> : <p className="text-muted">{nextHref ? "The employer has asked for one more test." : "The employer will review your result and be in touch about next steps."}</p>}
        {nextHref && <a href={nextHref} className="btn-primary inline-block">Start the next test</a>}
      </div>
    );
  }
  if (submitting) return <p className="card text-center text-muted">Scoring your test… this takes a few seconds.</p>;
  if (Object.keys(answers).length >= items.length) {
    return (
      <div className="card space-y-3">
        <p className="text-sm">All done. Submit to see your score.</p>
        <button className="btn-primary" onClick={() => submit(answers)}>Submit</button>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      </div>
    );
  }

  const isLast = idx + 1 === items.length;
  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Question {idx + 1} of {items.length} · {TITLES[item.type]}</span>
        <span>{phase === "recording" ? `${Math.max(0, left)}s left` : ""}</span>
      </div>
      <div className="h-1 rounded-full bg-line"><div className="h-full rounded-full bg-brand" style={{ width: `${(idx / items.length) * 100}%` }} /></div>
      <p className="text-sm text-muted">{HELP[item.type]}</p>
      {item.type !== "repeat" ? (
        <p className={`rounded-2xl bg-deep p-4 font-serif ${item.type === "read" ? "text-xl" : "text-lg"}`}>{item.text}</p>
      ) : (
        <div className="rounded-2xl bg-deep p-4 text-center">
          <button className="btn-ghost" disabled={phase !== "ready" || plays >= 2} onClick={play}>
            {phase === "playing" ? "Playing…" : plays === 0 ? "▶ Play the sentence" : plays === 1 ? "▶ Play once more" : "No more plays"}
          </button>
        </div>
      )}

      {phase === "recording" && <p className="min-h-[3rem] rounded-xl border border-line p-3 text-sm text-muted">{live || "Listening…"}</p>}
      {phase === "review" && (
        <p className="min-h-[3rem] rounded-xl border border-line p-3 text-sm">
          {live ? <><span className="text-xs text-muted">We heard: </span>{live}</> : <span className="text-muted">We couldn&apos;t hear anything. Please try again.</span>}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        {phase === "ready" && (
          <button className="btn-primary" disabled={item.type === "repeat" && !heardOnce} onClick={startRecording}>● Start speaking</button>
        )}
        {phase === "recording" && <button className="btn-primary" onClick={() => void finish()}>■ Done</button>}
        {phase === "review" && (
          <>
            {!live && <button className="btn-ghost" onClick={() => { setPhase("ready"); setLive(""); }}>Try again</button>}
            <button className="btn-primary" onClick={() => void next(true)}>{isLast ? "Submit test" : "Next"}</button>
          </>
        )}
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
