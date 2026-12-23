import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";
import { evaluateInterview, evaluateForEmployer, type AnswerRecord, type Question } from "@/lib/claude";
import { allow, tooMany } from "@/lib/rate-limit";
import { notifyTeam } from "@/lib/alerts";

export const maxDuration = 300;

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`finish:${user.id}`, 6, 60)) return tooMany();

  const { admin, interview } = await loadOwnInterview(id, user.id);
  if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  if (interview.status === "completed") return NextResponse.json({ ok: true });

  const answers = interview.answers as Record<string, AnswerRecord>;
  const answered = Object.values(answers).filter((a) => a.text?.trim()).length;
  if (answered === 0) {
    return NextResponse.json({ error: "Answer at least one question before finishing." }, { status: 400 });
  }

  // Claim the interview for scoring (one evaluation at a time; a claim older than 3 minutes is treated as abandoned).
  const stale = new Date(Date.now() - 3 * 60 * 1000).toISOString();
  const { data: claim } = await admin
    .from("interviews")
    .update({ scoring_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "in_progress")
    .or(`scoring_at.is.null,scoring_at.lt.${stale}`)
    .select("id")
    .maybeSingle();
  if (!claim) return NextResponse.json({ error: "Your interview is already being scored. Please wait a moment." }, { status: 409 });
  const release = () => admin.from("interviews").update({ scoring_at: null }).eq("id", id);

  const failed = (what: string) =>
    notifyTeam(`finish:${id}`, "Proveo: a visitor's interview couldn't be completed", [
      `${user.email || "A user"} finished ${interview.mode === "audio" ? "an audio" : interview.mode === "text" ? "a chat" : "a video"} interview${interview.org_id ? " for an employer" : ""}, but ${what}.`,
      "Their answers are saved, and they can open the interview again to retry.",
    ]);

  if (interview.org_id) {
    const res = await finishSponsored(admin, interview, answers);
    if (res.status >= 400) {
      await release();
      failed("it couldn't be submitted");
    }
    return res;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("experience_level")
    .eq("id", user.id)
    .single();

  // Average each numeric delivery metric across answers (audio/video only).
  const sums: Record<string, { total: number; n: number }> = {};
  for (const a of Object.values(answers)) {
    for (const [k, v] of Object.entries(a.metrics || {})) {
      if (typeof v !== "number" || !Number.isFinite(v)) continue;
      sums[k] ||= { total: 0, n: 0 };
      sums[k].total += v;
      sums[k].n += 1;
    }
  }
  const deliveryMetrics = Object.keys(sums).length
    ? Object.fromEntries(Object.entries(sums).map(([k, { total, n }]) => [k, Math.round((total / n) * 100) / 100]))
    : undefined;

  let report;
  try {
    report = await evaluateInterview({
      mode: interview.mode,
      targetRole: interview.target_role,
      experienceLevel: profile?.experience_level || "not specified",
      questions: interview.questions as Question[],
      answers,
      deliveryMetrics,
    });
  } catch (e) {
    console.error("Evaluation failed", e);
    await release();
    failed("the report failed");
    return NextResponse.json({ error: "Couldn't score your interview. Please try again." }, { status: 502 });
  }

  const { error: fbErr } = await admin
    .from("interview_feedback")
    .upsert({ interview_id: id, user_id: user.id, report: { ...report, delivery_metrics: deliveryMetrics || null } });
  if (fbErr) {
    console.error("Saving report failed", fbErr.message);
    await release();
    failed("the report couldn't be saved");
    return NextResponse.json({ error: "Couldn't save your report." }, { status: 500 });
  }

  const { error: doneErr } = await admin
    .from("interviews")
    .update({ status: "completed", completed_at: new Date().toISOString(), overall_score: report.overall_score })
    .eq("id", id);
  if (doneErr) {
    console.error("Marking interview complete failed", doneErr.message);
    await release();
    failed("it couldn't be marked as complete");
    return NextResponse.json({ error: "Couldn't save your report. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

/**
 * Employer-sponsored interview: the report goes to the employer only (the candidate doesn't get one).
 * It is built from the questions and the candidate's words ONLY. No delivery or body-language data exists for
 * these interviews (the answer route never stores it), and none is passed to the evaluator or saved here.
 */
async function finishSponsored(
  admin: Awaited<ReturnType<typeof loadOwnInterview>>["admin"],
  interview: Record<string, unknown> & { id: string; questions: unknown; mode: string; target_role: string; integrity?: unknown; invite_id?: string | null },
  answers: Record<string, AnswerRecord>,
) {
  const questions = interview.questions as Question[];
  const { data: invite } = await admin.from("candidate_invites").select("id, cv_screen_id, org_role_id").eq("id", interview.invite_id).single();
  if (!invite) return NextResponse.json({ error: "Invitation not found." }, { status: 404 });

  let report;
  try {
    report = await evaluateForEmployer({ roleTitle: interview.target_role, questions, answers });
  } catch (e) {
    console.error("Employer evaluation failed", e);
    return NextResponse.json({ error: "Couldn't submit your interview. Please try again." }, { status: 502 });
  }

  const transcript = questions.map((q) => ({ id: q.id, area: q.area || null, question: q.question, answer: answers[q.id]?.text?.trim() || "" }));
  const integrity = {
    mode: interview.mode,
    answered: transcript.filter((t) => t.answer).length,
    total: questions.length,
    tab_switches: Number((interview.integrity as { tab_switches?: number } | null)?.tab_switches) || 0,
    typed_answers: questions.filter((q) => (answers[q.id] as { typed?: boolean } | undefined)?.typed && answers[q.id]?.text?.trim()).length,
  };
  const { error } = await admin.from("org_interview_reports").upsert({
    interview_id: interview.id,
    cv_screen_id: invite.cv_screen_id,
    org_role_id: invite.org_role_id,
    overall_score: report.overall_score,
    report: { ...report, transcript, integrity },
  });
  if (error) {
    console.error("Saving employer report failed", error.message);
    return NextResponse.json({ error: "Couldn't submit your interview. Please try again." }, { status: 500 });
  }
  await admin.from("interviews").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", interview.id);
  await admin.from("cv_screens").update({ status: "completed" }).eq("id", invite.cv_screen_id);
  return NextResponse.json({ ok: true, sponsored: true });
}
