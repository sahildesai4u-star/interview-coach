import { NextResponse } from "next/server";
import { evaluateInterview, generateQuestions, summarizeCv } from "@/lib/claude";

// TEMPORARY end-to-end check of the AI pipeline with a fictional CV. Remove after testing.
export const maxDuration = 120;
const CV = `Rahul Verma
Team Leader – Customer Support (Banking) | Pune | rahul.verma@example.com
Experience: 6 years
- Team Leader, ABC Outsourcing (2022–present): led 18 agents on a UK banking KYC/AML process; cut AHT 12%, improved CSAT from 82% to 89%; handled rostering and shrinkage.
- Senior Associate, XYZ Services (2019–2022): card disputes and chargebacks; top QA scorer 5 quarters.
- Gap: Jan–Aug 2019 (family reasons).
Skills: Excel, Power BI, Salesforce, KPI reporting, coaching, escalation handling.
Education: B.Com, Pune University. Six Sigma Yellow Belt.`;

export async function GET(req: Request) {
  if (new URL(req.url).searchParams.get("t") !== "68283997358a546760665803") return NextResponse.json({ error: "nope" }, { status: 404 });
  const t0 = Date.now();
  const summary = await summarizeCv(CV);
  const t1 = Date.now();
  const questions = await generateQuestions({ targetRole: "Assistant Manager – Operations", experienceLevel: "6-10", industry: "BPO", language: "English", cvText: CV, count: 6, spoken: true });
  const t2 = Date.now();
  const answers = Object.fromEntries(questions.map((q, i) => [q.id, {
    text: i === 0 ? "So um basically I am Rahul, I have six years in banking customer support, currently team leader for 18 agents on a UK KYC process where I reduced AHT by 12 percent and improved CSAT to 89." : "I would first understand the issue, talk to the team, and then fix it with a plan and follow up on the results.",
    seconds: 45,
    metrics: { wpm: 172, fillers_per_min: 5.2, long_pauses: 2, start_delay_s: 3.1, pitch_variation_st: 1.4, volume_variation: 0.22, eye_contact_pct: 48, upright_pct: 81, smile_pct: 6, head_movement: 0.3, hand_visible_pct: 10 },
  }]));
  const report = await evaluateInterview({ mode: "video", targetRole: "Assistant Manager – Operations", experienceLevel: "6-10", questions, answers, deliveryMetrics: { wpm: 172, fillers_per_min: 5.2, eye_contact_pct: 48 } });
  const t3 = Date.now();
  return NextResponse.json({
    cvName: summary.name, headline: summary.headline,
    questions: questions.map((q) => q.type + ": " + q.question),
    score: report.overall_score, verdict: report.verdict,
    dims: report.dimensions.map((d) => d.name + "=" + d.score),
    perQuestion: report.per_question.length, deliveryNotes: report.delivery_notes?.length, prepPlanDays: report.prep_plan?.length,
    firstDelivery: report.delivery_notes?.[0],
    ms: { cv: t1 - t0, questions: t2 - t1, evaluate: t3 - t2 },
  });
}
