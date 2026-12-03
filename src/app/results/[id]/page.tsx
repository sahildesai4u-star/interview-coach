import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import type { FeedbackReport, Question } from "@/lib/claude";
import { MODES, PACKS, type InterviewMode } from "@/lib/config";
import PayButton from "@/components/pay-button";
import { getPrices } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import { unlockPrice } from "@/lib/first-report";
import { ScoreRing } from "@/components/ui";
import { WEEK_PASS } from "@/lib/config";
import ShareScore from "@/components/share-score";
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

  // Locked report: show a real taste (verdict, the top fix, skill names and one answer's feedback). Only these
  // pieces are sent to the page; the rest of the report stays on the server until it's unlocked.
  let teaser: { verdict: string; fix: string | null; skills: { name: string; score: number }[]; firstQ: { question: string; score: number; feedback: string } | null } | null = null;
  let price = interview.price_inr as number;
  if (!unlocked) {
    const { data: full } = await createAdminClient().from("interview_feedback").select("report").eq("interview_id", id).maybeSingle();
    const r = full?.report as FeedbackReport | undefined;
    if (r) {
      const q0 = questions[0];
      const pq = r.per_question.find((p) => p.id === q0?.id);
      teaser = {
        verdict: r.verdict,
        fix: r.improvements[0] || null,
        skills: r.dimensions.map((d) => ({ name: d.name, score: d.score })),
        firstQ: q0 && pq ? { question: q0.question, score: pq.score, feedback: pq.feedback } : null,
      };
    }
    price = await unlockPrice(user.id, interview.price_inr, interview.id);
  }
  const firstOffer = !unlocked && price < interview.price_inr;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex justify-between text-sm">
        <Link href="/dashboard" className="text-muted hover:text-ink">← Dashboard</Link>
        <Link href={`/support?interview=${id}`} className="text-muted hover:text-ink">Report a problem</Link>
      </div>

      <div className="relative overflow-hidden rounded-[28px] bg-linear-to-br from-[#1e1b4b] via-[#2e2a7a] to-brand-dark p-7 text-white shadow-xl shadow-indigo-900/20 sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#6d5efc]/40 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-8">
          <ScoreRing value={score} size={150} dark label="Overall" />
          <div className="min-w-[220px] flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">{MODES[mode].label} · {interview.target_role}</p>
            <p className="mt-2 font-serif text-2xl font-bold leading-snug">{report?.verdict || teaser?.verdict || "Your interview is scored."}</p>
            <p className="mt-2 text-sm text-white/70">{new Date(interview.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
            {interview.overall_score !== null && interview.status === "completed" && (
              <ShareScore kind="interview" id={id} text={`I scored ${score}/100 in an AI mock interview for ${interview.target_role}.`} className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25" />
            )}
          </div>
        </div>
      </div>

      {!unlocked && (
        <>
          {teaser?.fix && (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-900">Fix this first · free preview</p>
              <p className="mt-2 text-amber-950">{teaser.fix}</p>
            </div>
          )}

          {teaser?.firstQ && (
            <div className="card">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">1. {teaser.firstQ.question}</p>
                <span className={`shrink-0 font-bold ${scoreColour(teaser.firstQ.score)}`}>{teaser.firstQ.score}</span>
              </div>
              <p className="mt-3 text-xs font-bold uppercase text-muted">Feedback · free preview</p>
              <p className="mt-1 text-sm">{teaser.firstQ.feedback}</p>
            </div>
          )}

          <div className="relative overflow-hidden rounded-[28px] border border-line bg-white shadow-[0_30px_70px_-35px_rgba(49,46,129,0.35)]">
            <div className="pointer-events-none select-none space-y-4 p-7 blur-[6px]" aria-hidden="true">
              {(teaser?.skills.length ? teaser.skills : [{ name: "Answer quality", score: 0 }, { name: "Role knowledge", score: 0 }, { name: "Clarity", score: 0 }]).map((d, i) => (
                <div key={d.name}>
                  <div className="flex justify-between text-sm"><span className="font-medium">{d.name}</span><span className="font-bold">••</span></div>
                  <div className="mt-1 h-2 rounded-full bg-raised"><div className="h-full rounded-full bg-brand" style={{ width: `${45 + ((i * 17) % 40)}%` }} /></div>
                </div>
              ))}
              <p className="text-sm">Question 2 feedback and a stronger sample answer, question 3 feedback and a stronger sample answer, your pace and filler words, and your 7-day prep plan.</p>
            </div>
            <div className="absolute inset-0 grid place-items-center bg-white/55 p-6 backdrop-blur-[1px]">
              <div className="w-full max-w-md text-center">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Your full report</p>
                <h2 className="mt-2 font-serif text-2xl font-extrabold">See every score, every answer reviewed, and your prep plan</h2>
                <ul className="mx-auto mt-4 max-w-xs space-y-1 text-left text-sm">
                  <li>✓ All {teaser?.skills.length || "skill"} skill scores with comments</li>
                  <li>✓ Feedback and a stronger answer for all {questions.length} questions</li>
                  {mode !== "text" && <li>✓ {mode === "video" ? "Eye contact, posture, " : ""}pace, pauses and filler words</li>}
                  <li>✓ Your personal 7-day prep plan</li>
                </ul>
                <div className="mt-5">
                  <PayButton body={{ interviewId: id }} label={firstOffer ? `Unlock for ₹${price} (first report offer)` : `Unlock for ₹${price}`} className="btn-primary w-full !py-3" />
                  {firstOffer && <p className="mt-2 text-xs text-muted"><s>₹{interview.price_inr}</s> · ₹{price} on your first report only</p>}
                </div>
                <div className="mt-4 rounded-2xl border border-line bg-white p-3 text-left text-xs">
                  <b>Interview coming up?</b> The <b>Interview Week Pass</b> gives you {WEEK_PASS.reports} reports, a CV rewrite and an English retest for ₹{WEEK_PASS.priceInr} over {WEEK_PASS.days} days. <Link href="/pricing#pass" className="font-semibold text-brand">See the pass →</Link>
                </div>
                <p className="mt-3 text-[11px] text-muted">UPI, cards and net banking · secure payment by Razorpay</p>
              </div>
            </div>
          </div>
        </>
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
            <h2 className="font-serif text-xl font-bold">Question by question</h2>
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
              <h2 className="font-semibold">Practise until it&apos;s second nature</h2>
              <p className="text-sm text-muted">
                Work on the fixes above, then take the interview again and see if your score moves.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(PACKS) as PackId[]).map((pid) => (
                <div key={pid} className="rounded-xl border border-line bg-deep p-4">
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
