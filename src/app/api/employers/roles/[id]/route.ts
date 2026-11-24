import { NextResponse } from "next/server";
import { requireOrg, cleanQuestions } from "@/lib/employers";

// Updates a role. Questions can be edited until locked. Interview settings and the view threshold can change any
// time; they only affect invites sent afterwards.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const g = await requireOrg(id, { allowInactive: true });
  if (!g.ok) return g.response;
  const role = g.role!;

  const body = (await request.json().catch(() => ({}))) as {
    questions?: unknown; lock?: boolean; threshold?: number; questionMode?: string; interviewMode?: string;
  };
  const update: Record<string, unknown> = {};

  if (body.threshold !== undefined) {
    const t = Math.round(Number(body.threshold));
    if (!Number.isFinite(t) || t < 0 || t > 100) return NextResponse.json({ error: "Threshold must be between 0 and 100." }, { status: 400 });
    update.threshold = t; // a view filter only: nobody is ever rejected or deleted because of it
  }
  if (body.questionMode !== undefined) update.question_mode = body.questionMode === "fixed" ? "fixed" : "random";
  if (body.interviewMode !== undefined) update.interview_mode = body.interviewMode === "audio" ? "audio" : "video";

  if (body.questions !== undefined || body.lock !== undefined) {
    if (g.org.status !== "active") return NextResponse.json({ error: "Your workspace is paused." }, { status: 403 });
    if (role.questions_locked) {
      return NextResponse.json({ error: "This question bank is locked so every candidate is measured the same way." }, { status: 409 });
    }
    if (body.questions !== undefined) {
      const cleaned = cleanQuestions(body.questions);
      if ("error" in cleaned) return NextResponse.json({ error: cleaned.error }, { status: 400 });
      update.questions = cleaned.questions;
      update.areas = cleaned.areas;
    }
    if (body.lock === true) update.questions_locked = true;
  }

  if (Object.keys(update).length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const { error } = await g.admin.from("org_roles").update(update).eq("id", id).eq("org_id", g.org.id);
  if (error) {
    console.error("Update role failed", error.message);
    return NextResponse.json({ error: "Couldn't save." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
