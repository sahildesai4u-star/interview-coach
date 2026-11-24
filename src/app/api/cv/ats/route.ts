import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { atsReview } from "@/lib/claude";

export const maxDuration = 60;
const FREE_CHECKS_PER_DAY = 5;

// Free ATS score for the CV on file (optionally against a pasted job description).
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const { jobDescription } = (await request.json().catch(() => ({}))) as { jobDescription?: string };

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("cv_text, target_role, blocked").eq("id", user.id).single();
  if (profile?.blocked) return NextResponse.json({ error: "Your account is on hold. Please contact support." }, { status: 403 });
  if (!profile?.cv_text) return NextResponse.json({ error: "Upload your CV first (Edit profile / CV)." }, { status: 400 });

  const since = new Date(Date.now() - 86400000).toISOString();
  const { count } = await admin.from("ats_checks").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  if ((count || 0) >= FREE_CHECKS_PER_DAY) {
    return NextResponse.json({ error: `You've used today's ${FREE_CHECKS_PER_DAY} free ATS checks. Try again tomorrow.` }, { status: 429 });
  }

  let report;
  try {
    report = await atsReview({ cvText: profile.cv_text, targetRole: profile.target_role || "the role in the CV", jobDescription: jobDescription?.trim() || null });
  } catch (e) {
    console.error("ATS review failed", e);
    return NextResponse.json({ error: "Couldn't score your CV right now. Please try again." }, { status: 502 });
  }

  const { data, error } = await admin
    .from("ats_checks")
    .insert({ user_id: user.id, target_role: profile.target_role, score: report.score, report })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: "Couldn't save the result." }, { status: 500 });
  return NextResponse.json({ id: data.id });
}
