import { NextResponse } from "next/server";
import { requireOrg, cleanQuestions } from "@/lib/employers";
import { ORG_DEFAULT_THRESHOLD } from "@/lib/config";
import { parseEndDate } from "@/lib/role-retention";

// Creates a job opening with its question bank. lock=true also locks the bank.
export async function POST(request: Request) {
  const g = await requireOrg();
  if (!g.ok) return g.response;

  const body = (await request.json().catch(() => ({}))) as {
    title?: string; jd?: string; questions?: unknown; lock?: boolean; questionMode?: string; interviewMode?: string; endsOn?: string;
  };
  const title = String(body.title || "").trim();
  const jd = String(body.jd || "").trim();
  if (!title || title.length > 150) return NextResponse.json({ error: "Add a job title (up to 150 characters)." }, { status: 400 });
  if (jd.length < 50 || jd.length > 12000) return NextResponse.json({ error: "The job description should be between a few lines and 12,000 characters." }, { status: 400 });
  const cleaned = cleanQuestions(body.questions);
  if ("error" in cleaned) return NextResponse.json({ error: cleaned.error }, { status: 400 });
  const end = parseEndDate(body.endsOn);
  if ("error" in end) return NextResponse.json({ error: end.error }, { status: 400 });

  const { data, error } = await g.admin
    .from("org_roles")
    .insert({
      org_id: g.org.id,
      title,
      jd_text: jd,
      questions: cleaned.questions,
      areas: cleaned.areas,
      questions_locked: body.lock === true,
      question_mode: body.questionMode === "fixed" ? "fixed" : "random",
      interview_mode: body.interviewMode === "audio" ? "audio" : "video",
      threshold: ORG_DEFAULT_THRESHOLD,
      ends_at: end.endsAt,
      created_by: g.user.id,
    })
    .select("id")
    .single();
  if (error) {
    console.error("Create role failed", error.message);
    return NextResponse.json({ error: "Couldn't save the role." }, { status: 500 });
  }
  return NextResponse.json({ id: data.id });
}
