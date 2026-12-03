import { NextResponse } from "next/server";
import { requireOrg } from "@/lib/employers";
import { draftQuestionBank } from "@/lib/claude";
import { BANK_AREAS, BANK_PER_AREA } from "@/lib/config";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";

export const maxDuration = 90;

// Drafts a question bank (6 skill areas x 3 questions) from a job title and description. Nothing is saved yet.
export async function POST(request: Request) {
  const g = await requireOrg();
  if (!g.ok) return g.response;
  if (!allow(`draft:${g.user.id}`, 15, 3600)) return tooMany();

  const body = (await request.json().catch(() => ({}))) as { title?: string; jd?: string };
  const title = String(body.title || "").trim();
  const jd = String(body.jd || "").trim();
  if (!title || title.length > 150) return NextResponse.json({ error: "Add a job title (up to 150 characters)." }, { status: 400 });
  if (jd.length < 50) return NextResponse.json({ error: "Paste the job description (at least a few lines)." }, { status: 400 });
  if (jd.length > 12000) return NextResponse.json({ error: "The job description is too long (max 12,000 characters)." }, { status: 400 });

  try {
    const bank = await draftQuestionBank({ title, jdText: jd, areas: BANK_AREAS, perArea: BANK_PER_AREA });
    return NextResponse.json(bank);
  } catch (e) {
    console.error("Draft question bank failed", e);
    return NextResponse.json({ error: "Couldn't draft questions right now. Please try again." }, { status: 502 });
  }
}
