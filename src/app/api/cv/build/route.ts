import { isOn } from "@/lib/switches";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { atsReview, buildResume, resumeToText } from "@/lib/claude";
import { getPrices } from "@/lib/pricing";
import { allow, tooMany } from "@/lib/rate-limit";

export const maxDuration = 120;

// Builds an ATS-friendly CV. The customer sees the before/after score and a preview free, and pays to unlock it.
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`cvbuild:${user.id}`, 2, 120)) return tooMany();
  if (!(await isOn("cv_rewrite"))) return NextResponse.json({ error: "The CV rewrite is paused for maintenance. Please try again later." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { jobDescription?: string; notes?: string };

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("cv_text, target_role, blocked").eq("id", user.id).single();
  if (profile?.blocked) return NextResponse.json({ error: "Your account is on hold. Please contact support." }, { status: 403 });
  if (!profile?.cv_text) return NextResponse.json({ error: "Upload your CV first (Edit profile / CV)." }, { status: 400 });

  // Cost guard: at most 2 unpaid builds in 24 hours.
  const since = new Date(Date.now() - 86400000).toISOString();
  const { count } = await admin.from("cv_builds").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("paid", false).gte("created_at", since);
  if ((count || 0) >= 2) {
    return NextResponse.json({ error: "Please unlock one of your built CVs before building another today." }, { status: 429 });
  }

  const targetRole = profile.target_role || "the role in the CV";
  const jd = body.jobDescription?.trim().slice(0, 6000) || null;
  const notes = body.notes?.trim().slice(0, 2000) || null;

  let resume, before, after;
  try {
    [resume, before] = await Promise.all([
      buildResume({ cvText: profile.cv_text, targetRole, jobDescription: jd, notes }),
      atsReview({ cvText: profile.cv_text, targetRole, jobDescription: jd }),
    ]);
    after = await atsReview({ cvText: resumeToText(resume), targetRole, jobDescription: jd });
  } catch (e) {
    console.error("CV build failed", e);
    return NextResponse.json({ error: "Couldn't build your CV right now. Please try again." }, { status: 502 });
  }

  const price = (await getPrices()).cvBuild.price;
  // A prepaid CV rewrite (from the Interview Week Pass) unlocks it straight away.
  const credit = price > 0 ? ((await admin.rpc("use_cv_credit", { p_user: user.id })).data === true) : false;
  const preview = {
    name: resume.name,
    headline: resume.headline,
    summary: resume.summary,
    roles: resume.experience.length,
    skills: resume.skills.slice(0, 6),
    added_keywords: before.missing_keywords.filter((k) => !after.missing_keywords.includes(k)).slice(0, 10),
  };

  const { data: build, error } = await admin
    .from("cv_builds")
    .insert({
      user_id: user.id,
      target_role: targetRole,
      job_description: jd,
      price_inr: price,
      paid: price === 0 || credit,
      score_before: before.score,
      score_after: after.score,
      preview,
    })
    .select("id")
    .single();
  if (error) {
    if (credit) await admin.rpc("add_cv_credit", { p_user: user.id, p_n: 1 });
    return NextResponse.json({ error: "Couldn't save your CV." }, { status: 500 });
  }

  await admin.from("cv_build_results").insert({ build_id: build.id, user_id: user.id, resume });
  await admin.from("ats_checks").insert({ user_id: user.id, target_role: targetRole, score: before.score, report: before, source: "build" });
  return NextResponse.json({ id: build.id });
}
