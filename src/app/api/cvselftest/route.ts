import { NextResponse } from "next/server";
import { atsReview, buildResume, resumeToText } from "@/lib/claude";
// TEMPORARY: checks the CV pipeline on a fictional CV. Remove after testing.
export const maxDuration = 120;
const CV = `Rahul Verma | rahul.verma@example.com | +91 90000 00000 | Pune
Team Leader at ABC Outsourcing since 2022. Handle 18 agents for UK bank KYC and AML. Reduced AHT 12%. CSAT went from 82 to 89.
Senior Associate at XYZ Services 2019-2022, card disputes and chargebacks. Best QA scores.
B.Com Pune University 2018. Six Sigma Yellow Belt. Skills: Excel, Power BI, Salesforce.`;
export async function GET(req: Request) {
  if (new URL(req.url).searchParams.get("t") !== "41a6acc1d776a563b0c01a2f") return NextResponse.json({ error: "nope" }, { status: 404 });
  const t0 = Date.now();
  const [resume, before] = await Promise.all([
    buildResume({ cvText: CV, targetRole: "Assistant Manager – Operations", jobDescription: null, notes: null }),
    atsReview({ cvText: CV, targetRole: "Assistant Manager – Operations" }),
  ]);
  const after = await atsReview({ cvText: resumeToText(resume), targetRole: "Assistant Manager – Operations" });
  return NextResponse.json({ ms: Date.now() - t0, before: before.score, after: after.score, missing: before.missing_keywords.slice(0, 6), headline: resume.headline, firstBullets: resume.experience[0]?.bullets.slice(0, 3), notes: resume.notes_for_candidate.slice(0, 3), roles: resume.experience.map((e) => e.title + " @ " + e.company + " " + e.start + "-" + e.end) });
}
