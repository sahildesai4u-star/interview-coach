import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import type { FeedbackReport, Question } from "@/lib/claude";
import UnlockButton from "./unlock-button";

function scoreColour(s: number) {
  return s >= 75 ? "text-emerald-600" : s >= 55 ? "text-accent" : "text-red-600";
}

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");

  const { data: interview } = await supabase.from("interviews").select("*").eq("id", id).single();
  if (!interview) notFound();
  if (interview.status !== "completed") redirect(`/interview/${id}`);

  const unlocked = interview.paid || interview.price_inr === 0;
  // RLS only returns this row once the interview is unlocked.
  const { data: fb } = unlocked
    ? await supabase.from("interview_feedback").select("report").eq("interview_id", id).single()
    : { data: null };
  const report = fb?.report as FeedbackReport | undefined;
  const questions = interview.questions as Question[];
  const answers = interview.answers as Record<string, { text: string }>;
  const score = interview.overall_score ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">← Dashboard</Link>

      <div className="card flex flex-col items-center gap-2 text-center">
        <p className="text-sm text-muted">Overall score · {interview.target_role}</p>
        <p className={`text-6xl font-extrabold ${scoreColour(score)}`}>{score}<span className="text-2xl text-muted">/100</span></p>
        {report && <p className="max-w-xl text-sm">{report.verdict}</p>}
      </div>

      {!unlocked && (
        <div className="card space-y-3 text-center">
          <h2 className="text-lg font-semibold">Unlock your full report</h2>
          <ul className="mx-auto max-w-sm space-y-1 text-left text-sm text-muted">
            <li>✓ Scores for every skill the interviewer judged</li>
            <li>✓ Question-by-question feedback</li>
            <li>✓ A better sample answer for every question</li>
            <li>✓ Your top strengths and what to fix first</li>
          </ul>
          <UnlockButton interviewId={id} price={interview.price_inr} />
          <p className="text-xs text-muted">UPI, cards and net banking · secure payment</p>
        </div>
      )}

      {report && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card">
              <h2 className="font-semibold text-emerald-700">What went well</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{report.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div className="card">
              <h2 className="font-semibold text-red-700">Fix these first</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{report.improvements.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          </div>

          <div className="card space-y-4">
            <h2 className="font-semibold">Skill scores</h2>
            {report.dimensions.map((d) => (
              <div key={d.name}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{d.name}</span>
                  <span className={`font-semibold ${scoreColour(d.score)}`}>{d.score}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${d.score}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted">{d.comment}</p>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Question by question</h2>
            {questions.map((q, i) => {
              const pq = report.per_question.find((p) => p.id === q.id);
              return (
                <details key={q.id} className="card group" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                    <span className="font-medium">{i + 1}. {q.question}</span>
                    {pq && <span className={`shrink-0 font-bold ${scoreColour(pq.score)}`}>{pq.score}</span>}
                  </summary>
                  <div className="mt-4 space-y-3 text-sm">
                    <div>
                      <p className="text-xs font-semibold uppercase text-muted">Your answer</p>
                      <p className="mt-1 whitespace-pre-wrap">{answers[q.id]?.text || "(no answer)"}</p>
                    </div>
                    {pq && (
                      <>
                        <div>
                          <p className="text-xs font-semibold uppercase text-muted">Feedback</p>
                          <p className="mt-1">{pq.feedback}</p>
                        </div>
                        <div className="rounded-xl bg-brand/5 p-3">
                          <p className="text-xs font-semibold uppercase text-brand">A stronger answer</p>
                          <p className="mt-1 whitespace-pre-wrap">{pq.better_answer}</p>
                        </div>
                      </>
                    )}
                  </div>
                </details>
              );
            })}
          </div>

          <div className="card">
            <h2 className="font-semibold">Your next steps</h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{report.next_steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <Link href="/dashboard" className="btn-primary mt-4">Practise again</Link>
          </div>
        </>
      )}
    </div>
  );
}
