import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import type { FeedbackReport, Question } from "@/lib/claude";
import { MODES, PACKS, type InterviewMode } from "@/lib/config";
import PayButton from "@/components/pay-button";
import { getPrices } from "@/lib/pricing";
import type { PackId } from "@/lib/config";

function scoreColour(s: number) {
  return s >= 75 ? "text-emerald-600" : s >= 55 ? "text-accent" : "text-red-600";
}

// Friendly labels and "good range" for delivery metrics.
const METRICS: Record<string, { label: string; unit?: string; good: (v: number) => boolean; hint: string }> = {
  wpm: { label: "Speaking pace", unit: "wpm", good: (v) => v >= 120 && v <= 165, hint: "Aim for 120–160" },
  fillers_per_min: { label: "Filler words", unit: "/min", good: (v) => v <= 3, hint: "Under 3 per minute" },
  long_pauses: { label: "Long pauses per answer", good: (v) => v <= 1, hint: "0–1 is ideal" },
  start_delay_s: { label: "Time to start answering", unit: "s", good: (v) => v <= 4, hint: "Under 4s" },
  pitch_variation_st: { label: "Voice expressiveness", unit: "st", good: (v) => v >= 2, hint: "2+ sounds engaged" },
  eye_contact_pct: { label: "Eye contact", unit: "%", good: (v) => v >= 60, hint: "60%+ of the time" },
  upright_pct: { label: "Upright posture", unit: "%", good: (v) => v >= 70, hint: "70%+ of the time" },
  smile_pct: { label: "Warm expression", unit: "%", good: (v) => v >= 10 && v <= 50, hint: "10–40% light smile" },
  head_movement: { label: "Head restlessness", good: (v) => v <= 0.5, hint: "Lower is calmer" },
  hand_visible_pct: { label: "Hand gestures visible", unit: "%", good: (v) => v >= 15, hint: "Some natural gestures help" },
};

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");

  const [{ data: interview }, { data: fbRow }, prices] = await Promise.all([
    supabase.from("interviews").select("*").eq("id", id).single(),
    // Row Level Security returns this only when the report is unlocked, so it's safe to ask in parallel.
    supabase.from("interview_feedback").select("report").eq("interview_id", id).maybeSingle(),
    getPrices(),
  ]);
  if (!interview) notFound();
  if (interview.status !== "completed") redirect(`/interview/${id}`);

  const unlocked = interview.paid || interview.price_inr === 0;
  const fb = unlocked ? fbRow : null;
  const report = fb?.report as (FeedbackReport & { delivery_metrics?: Record<string, number> | null }) | undefined;
  const questions = interview.questions as Question[];
  const answers = interview.answers as Record<string, { text: string }>;
  const score = interview.overall_score ?? 0;
  const mode = interview.mode as InterviewMode;
  const metrics = Object.entries(report?.delivery_metrics || {}).filter(([k]) => METRICS[k]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex justify-between text-sm">
        <Link href="/dashboard" className="text-muted hover:text-ink">← Dashboard</Link>
        <Link href={`/support?interview=${id}`} className="text-muted hover:text-ink">Report a problem</Link>
      </div>

      <div className="card flex flex-col items-center gap-2 text-center">
        <p className="text-sm text-muted">{MODES[mode].label} · {interview.target_role}</p>
        <p className={`text-6xl font-extrabold ${scoreColour(score)}`}>{score}<span className="text-2xl text-muted">/100</span></p>
        {report && <p className="max-w-xl text-sm">{report.verdict}</p>}
      </div>

      {!unlocked && (
        <div className="card space-y-3 text-center">
          <h2 className="text-lg font-semibold">Unlock your full report</h2>
          <ul className="mx-auto max-w-sm space-y-1 text-left text-sm text-muted">
            <li>✓ Scores for every skill the interviewer judged</li>
            <li>✓ {mode === "video" ? "Eye contact, posture, gestures, " : ""}pace, pauses and filler words</li>
            <li>✓ Question-by-question feedback with better sample answers</li>
            <li>✓ Your personal 7-day prep plan</li>
          </ul>
          <PayButton body={{ interviewId: id }} label={`Unlock for ₹${interview.price_inr}`} />
          <p className="text-xs text-muted">UPI, cards and net banking · secure payment by Razorpay</p>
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

          {metrics.length > 0 && (
            <div className="card">
              <h2 className="font-semibold">How you came across</h2>
              <p className="text-xs text-muted">Measured on your device, averaged across your answers.</p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {metrics.map(([k, v]) => {
                  const m = METRICS[k];
                  const ok = m.good(v);
                  return (
                    <div key={k} className="rounded-xl border border-line p-3">
                      <p className="text-xs text-muted">{m.label}</p>
                      <p className={`text-xl font-bold ${ok ? "text-emerald-600" : "text-accent"}`}>
                        {v}{m.unit && <span className="text-xs font-medium text-muted"> {m.unit}</span>}
                      </p>
                      <p className="text-[11px] text-muted">{ok ? "✓ " : ""}{m.hint}</p>
                    </div>
                  );
                })}
              </div>
              {report.delivery_notes && report.delivery_notes.length > 0 && (
                <div className="mt-5 space-y-3">
                  {report.delivery_notes.map((n) => (
                    <div key={n.area + n.observation} className="text-sm">
                      <p className="font-semibold">{n.area}</p>
                      <p className="text-muted">{n.observation}</p>
                      <p className="mt-0.5">👉 {n.tip}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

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

          {report.prep_plan && report.prep_plan.length > 0 && (
            <div className="card">
              <h2 className="font-semibold">Your 7-day prep plan</h2>
              <ol className="mt-3 space-y-2 text-sm">
                {report.prep_plan.map((d) => (
                  <li key={d.day} className="flex gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand/10 text-xs font-bold text-brand">D{d.day}</span>
                    <span><b>{d.focus}:</b> {d.task}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="card">
            <h2 className="font-semibold">Your next steps</h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{report.next_steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>

          {/* Upsell: the moment of highest motivation is right after seeing what to fix. */}
          <div className="card space-y-4 border-brand/30 bg-brand/5">
            <div>
              <h2 className="font-semibold">Practise until it's second nature</h2>
              <p className="text-sm text-muted">
                Candidates who practise 3–5 times walk in calmer and sharper. Retake the interview and watch your score climb.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(PACKS) as PackId[]).map((pid) => (
                <div key={pid} className="rounded-xl border border-line bg-white p-4">
                  <p className="font-semibold">{PACKS[pid].label}</p>
                  <p className="text-sm"><b className="text-lg">₹{prices.packs[pid].price}</b> <span className="text-muted line-through">₹{prices.packs[pid].price + prices.packs[pid].save}</span> <span className="font-semibold text-emerald-600">Save ₹{prices.packs[pid].save}</span></p>
                  <PayButton body={{ pack: pid }} label="Get pack" className="btn-primary mt-3 w-full" />
                </div>
              ))}
            </div>
            <Link href="/dashboard" className="btn-ghost">Practise again</Link>
          </div>
        </>
      )}
    </div>
  );
}
