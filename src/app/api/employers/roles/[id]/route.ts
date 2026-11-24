import { NextResponse } from "next/server";
import { requireOrg, cleanQuestions } from "@/lib/employers";

// Updates a role: edit questions or lock them (until locked), or save the view threshold (any time).
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const g = await requireOrg(id);
  if (!g.ok) return g.response;
  const role = g.role!;

  const body = (await request.json().catch(() => ({}))) as { questions?: unknown; lock?: boolean; threshold?: number };
  const update: Record<string, unknown> = {};

  if (body.threshold !== undefined) {
    const t = Math.round(Number(body.threshold));
    if (!Number.isFinite(t) || t < 0 || t > 100) return NextResponse.json({ error: "Threshold must be between 0 and 100." }, { status: 400 });
    update.threshold = t; // a view filter only: nobody is ever rejected or deleted because of it
  }

  if (body.questions !== undefined || body.lock !== undefined) {
    if (role.questions_locked) {
      return NextResponse.json({ error: "These questions are locked so every candidate gets the same ones." }, { status: 409 });
    }
    if (body.questions !== undefined) {
      const cleaned = cleanQuestions(body.questions);
      if ("error" in cleaned) return NextResponse.json({ error: cleaned.error }, { status: 400 });
      update.questions = cleaned.questions;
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
