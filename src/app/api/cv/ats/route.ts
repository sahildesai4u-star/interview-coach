import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { atsReview } from "@/lib/claude";
import { ATS_FREE_PER_MONTH, ATS_FREE_WINDOW_DAYS } from "@/lib/config";
import { isOn } from "@/lib/switches";
import { allow, tooMany } from "@/lib/rate-limit";

export const maxDuration = 60;

// ATS score for the CV on file (optionally against a pasted job description).
// One free check per account per month; extra checks are bought one at a time.
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`ats:${user.id}`, 4, 60)) return tooMany();
  if (!(await isOn("ats_checks"))) return NextResponse.json({ error: "ATS checks are paused for maintenance. Please try again later." }, { status: 503 });
  const { jobDescription } = (await request.json().catch(() => ({}))) as { jobDescription?: string };

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("cv_text, target_role, blocked").eq("id", user.id).single();
  if (profile?.blocked) return NextResponse.json({ error: "Your account is on hold. Please contact support." }, { status: 403 });
  if (!profile?.cv_text) return NextResponse.json({ error: "Upload your CV first (Edit profile / CV)." }, { status: 400 });

  // Free allowance: rolling 30 days, counting only checks that were not paid for and not part of a CV rewrite.
  const since = new Date(Date.now() - ATS_FREE_WINDOW_DAYS * 86400000).toISOString();
  const { count } = await admin
    .from("ats_checks")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("source", "check")
    .eq("via_credit", false)
    .gte("created_at", since);
  let viaCredit = false;
  if ((count || 0) >= ATS_FREE_PER_MONTH) {
    const { data: used } = await admin.rpc("consume_ats_credit", { p_user: user.id });
    if (!used) {
      return NextResponse.json({ error: "You've used this month's free ATS check. Buy another check, or get your ATS-friendly CV rewrite below.", needsPayment: true }, { status: 402 });
    }
    viaCredit = true;
  }

  let report;
  try {
    report = await atsReview({ cvText: profile.cv_text, targetRole: profile.target_role || "the role in the CV", jobDescription: String(jobDescription || "").trim().slice(0, 6000) || null });
  } catch (e) {
    console.error("ATS review failed", e);
    // A paid check that failed is given back.
    if (viaCredit) await admin.rpc("add_ats_credit", { p_user: user.id, p_n: 1 });
    return NextResponse.json({ error: "Couldn't score your CV right now. Please try again." }, { status: 502 });
  }

  // Two free checks started at the same moment both pass the test above: only the first to finish is free.
  if (!viaCredit) {
    const { count: now } = await admin.from("ats_checks").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("source", "check").eq("via_credit", false).gte("created_at", since);
    if ((now || 0) >= ATS_FREE_PER_MONTH) return NextResponse.json({ error: "Your free ATS check for this month has just been used. Refresh the page to see it.", needsPayment: true }, { status: 402 });
  }

  const { data, error } = await admin
    .from("ats_checks")
    .insert({ user_id: user.id, target_role: profile.target_role, score: report.score, report, source: "check", via_credit: viaCredit })
    .select("id")
    .single();
  if (error) {
    if (viaCredit) await admin.rpc("add_ats_credit", { p_user: user.id, p_n: 1 });
    return NextResponse.json({ error: "Couldn't save the result. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ id: data.id });
}
