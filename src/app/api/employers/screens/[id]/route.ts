import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/employers";

const DECISIONS = ["shortlisted", "hired", "not_progressing"] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// A recruiter's own decision, rating, notes or a corrected email for one candidate. The AI never sets these.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  // RLS: only members of the candidate's organization can see the row.
  const { data: screen } = await supabase.from("cv_screens").select("id, org_role_id").eq("id", id).maybeSingle();
  if (!screen) return NextResponse.json({ error: "Candidate not found." }, { status: 404 });
  const g = await requireOrg(screen.org_role_id, { allowInactive: true });
  if (!g.ok) return g.response;

  const body = (await request.json().catch(() => ({}))) as { decision?: string | null; rating?: number | null; notes?: string; email?: string };
  const update: Record<string, unknown> = {};

  if (body.decision !== undefined) {
    if (body.decision !== null && !DECISIONS.includes(body.decision as (typeof DECISIONS)[number])) {
      return NextResponse.json({ error: "Unknown decision." }, { status: 400 });
    }
    update.decision = body.decision;
    update.decided_at = body.decision ? new Date().toISOString() : null;
  }
  if (body.rating !== undefined) {
    const r = body.rating === null ? null : Math.round(Number(body.rating));
    if (r !== null && (!Number.isFinite(r) || r < 1 || r > 5)) return NextResponse.json({ error: "Rating is 1 to 5." }, { status: 400 });
    update.rating = r;
  }
  if (body.notes !== undefined) update.notes = String(body.notes).slice(0, 4000);
  if (body.email !== undefined) {
    const email = String(body.email).trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    update.candidate_email = email;
  }
  if (Object.keys(update).length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const { error } = await g.admin.from("cv_screens").update(update).eq("id", id).eq("org_role_id", screen.org_role_id);
  if (error) {
    console.error("Update candidate failed", error.message);
    return NextResponse.json({ error: "Couldn't save." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
