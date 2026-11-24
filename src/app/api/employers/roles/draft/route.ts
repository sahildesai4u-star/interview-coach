import { NextResponse } from "next/server";
import { requireOrg } from "@/lib/employers";
import { draftRoleQuestions } from "@/lib/claude";
import { ORG_DEFAULT_QUESTIONS } from "@/lib/config";

export const maxDuration = 60;

// Drafts interview questions from a job title and description. Nothing is saved yet.
export async function POST(request: Request) {
  const g = await requireOrg();
  if (!g.ok) return g.response;

  const body = (await request.json().catch(() => ({}))) as { title?: string; jd?: string };
  const title = String(body.title || "").trim();
  const jd = String(body.jd || "").trim();
  if (!title || title.length > 150) return NextResponse.json({ error: "Add a job title (up to 150 characters)." }, { status: 400 });
  if (jd.length < 50) return NextResponse.json({ error: "Paste the job description (at least a few lines)." }, { status: 400 });
  if (jd.length > 12000) return NextResponse.json({ error: "The job description is too long (max 12,000 characters)." }, { status: 400 });

  try {
    const questions = await draftRoleQuestions({ title, jdText: jd, count: ORG_DEFAULT_QUESTIONS });
    return NextResponse.json({ questions });
  } catch (e) {
    console.error("Draft role questions failed", e);
    return NextResponse.json({ error: "Couldn't draft questions right now. Please try again." }, { status: 502 });
  }
}
