import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";
import { evaluateInterview, type AnswerRecord, type Question } from "@/lib/claude";

export const maxDuration = 120;

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const { admin, interview } = await loadOwnInterview(id, user.id);
  if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  if (interview.status === "completed") return NextResponse.json({ ok: true });

  const answers = interview.answers as Record<string, AnswerRecord>;
  const answered = Object.values(answers).filter((a) => a.text?.trim()).length;
  if (answered === 0) {
    return NextResponse.json({ error: "Answer at least one question before finishing." }, { status: 400 });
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
    return NextResponse.json({ error: "Couldn't score your interview. Please try again." }, { status: 502 });
  }

  const { error: fbErr } = await admin
    .from("interview_feedback")
    .upsert({ interview_id: id, user_id: user.id, report: { ...report, delivery_metrics: deliveryMetrics || null } });
  if (fbErr) return NextResponse.json({ error: "Couldn't save your report." }, { status: 500 });

  await admin
    .from("interviews")
    .update({ status: "completed", completed_at: new Date().toISOString(), overall_score: report.overall_score })
    .eq("id", id);

  return NextResponse.json({ ok: true });
}
