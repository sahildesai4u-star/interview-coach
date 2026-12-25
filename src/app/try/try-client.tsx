"use client";

import { useState } from "react";
import Link from "next/link";
import { ScoreRing } from "@/components/ui";
import { AuthCardBox } from "@/components/auth-card";
import { fireConversion, firstVisit } from "@/lib/analytics";
import type { TryQuestion, TryRole } from "@/lib/guest-try";

type Result = { id: string | null; overall: number; summary: string; answers: { id: string; score: number; good: string; fix: string }[] };

export default function TryClient({ roles, sets, initialRole, min, max }: { roles: TryRole[]; sets: Record<string, TryQuestion[]>; initialRole: string; min: number; max: number }) {
  const [role, setRole] = useState(initialRole);
  const [answers, setAnswers] = useState<{ a: string; b: string }>({ a: "", b: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [signupHint, setSignupHint] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const questions = role ? sets[role] : null;
  const roleName = roles.find((r) => r.slug === role)?.role || "";
  const ready = answers.a.trim().length >= min && answers.b.trim().length >= min;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    setSignupHint(false);
    const res = await fetch("/api/try", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role, answers, first: firstVisit() }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) {
      setError(data.error || "Something went wrong. Please try again.");
      setSignupHint(Boolean(data.signup));
      return;
    }
    setResult(data as Result);
    try { if (data.id) window.localStorage.setItem("guest_try_id", data.id); } catch { /* storage blocked */ }
    fireConversion("try_scored", { label: role });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result && questions) {
    return (
      <div className="mx-auto grid max-w-5xl items-start gap-10 pb-6 pt-2 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="font-semibold text-muted">Your try · {roleName}</p>
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <ScoreRing value={result.overall} size={120} label="out of 100" />
            <p className="max-w-[40ch] text-lg">{result.summary}</p>
          </div>
          <ol className="mt-8 space-y-5">
            {questions.map((q, i) => {
              const r = result.answers.find((x) => x.id === q.id);
              return (
                <li key={q.id} className="rounded-[14px] border border-line bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-semibold">{i + 1}. {q.q}</p>
                    <span className="shrink-0 rounded-full bg-surface px-3 py-1 text-sm font-bold">{r?.score ?? "–"}/100</span>
                  </div>
                  {r?.good && <p className="mt-3 text-[0.95rem]"><b className="text-[#0d7a52]">What worked:</b> {r.good}</p>}
                  {r?.fix && <p className="mt-2 text-[0.95rem]"><b className="text-[#b45309]">Fix this:</b> {r.fix}</p>}
                  <p className="mt-3 rounded-[10px] border border-dashed border-ink/25 bg-surface px-4 py-3 text-sm text-muted">A stronger version of your answer is in your free account.</p>
                </li>
              );
            })}
          </ol>
          <div className="mt-8 rounded-[14px] bg-ink p-6 text-white">
            <p className="text-lg font-bold">That was 2 questions. A real interview is 6, about you.</p>
            <ul className="mt-3 space-y-1.5 text-white/80">
              <li>Questions built from your own CV and the job you want</li>
              <li>Follow-ups when an answer is vague, like a real interviewer</li>
              <li>A stronger sample answer for every question</li>
              <li>Chat interviews are free, and your score is always free</li>
            </ul>
          </div>
        </div>
        <div id="signup" className="lg:sticky lg:top-28">
          <p className="hand mb-2 -rotate-1 text-center text-lg text-ink/75">save your score, it takes under a minute</p>
          <AuthCardBox next="/dashboard#practice" initialTab="signup" embedded />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl pb-6 pt-2">
      <p className="font-semibold text-muted">Free · no sign-up · about 3 minutes</p>
      <h1 className="mt-3 text-[2.3rem] sm:text-[3rem]">Try 2 interview questions now</h1>
      <p className="mt-4 max-w-[56ch] text-[1.1rem] text-muted">Pick your role, type your answers the way you&apos;d say them, and get a score with one fix for each answer.</p>

      <div className="mt-8">
        <p className="font-semibold">1. Which job are you preparing for?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {roles.map((r) => (
            <button
              key={r.slug}
              type="button"
              onClick={() => { setRole(r.slug); setError(""); }}
              aria-pressed={role === r.slug}
              className={`chip !px-3.5 !py-2 ${role === r.slug ? "!bg-ink !text-white" : "hover:!bg-brand/10"}`}
            >
              {r.short}
            </button>
          ))}
        </div>
      </div>

      {questions && (
        <form onSubmit={submit} className="mt-10 space-y-8">
          <p className="font-semibold">2. Answer like you&apos;re in the room</p>
          {questions.map((q, i) => {
            const v = answers[q.id];
            return (
              <div key={q.id}>
                <label htmlFor={`ans-${q.id}`} className="block text-lg font-semibold">Question {i + 1}: {q.q}</label>
                <textarea
                  id={`ans-${q.id}`}
                  className="input mt-3 min-h-36"
                  maxLength={max}
                  value={v}
                  onChange={(e) => setAnswers((s) => ({ ...s, [q.id]: e.target.value }))}
                  placeholder="Type your answer here. A few sentences is enough."
                />
                <p className="mt-1 text-right text-xs text-muted">{!v.trim() ? "Two or three sentences is plenty" : v.trim().length < min ? "Write a little more" : `${v.length} of ${max}`}</p>
              </div>
            );
          })}
          {error && (
            <p className="rounded-[10px] bg-red-50 px-4 py-3 text-sm text-red-800">
              {error} {signupHint && <Link href="/start/practice#signup" className="font-semibold underline">Create a free account</Link>}
            </p>
          )}
          <button type="submit" disabled={!ready || busy} className="btn-primary !px-6 !py-3 !text-base disabled:opacity-50">
            {busy ? "Scoring your answers…" : "Score my answers"}
          </button>
          <p className="text-sm text-muted">We don&apos;t keep your answers from this try. Only the score is saved, without your name.</p>
        </form>
      )}

      {!questions && (
        <p className="mt-10 text-muted">Already have an account? <Link href="/login" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">Sign in</Link> and start a full interview.</p>
      )}
    </div>
  );
}
