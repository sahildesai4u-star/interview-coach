import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateQuestions } from "@/lib/claude";
import { MODES, QUESTIONS_PER_INTERVIEW, type InterviewMode } from "@/lib/config";

export const maxDuration = 60;

const FREE_TEXT_PER_DAY = 3;

export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const { mode } = (await request.json()) as { mode: InterviewMode };
  const config = MODES[mode];
  if (!config || !config.available) {
    return NextResponse.json({ error: "This interview type is coming soon." }, { status: 400 });
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile?.onboarded || !profile.cv_text) {
    return NextResponse.json({ error: "Please finish your profile first." }, { status: 400 });
  }

  const admin = createAdminClient();

  // Limits that keep AI costs under control.
  if (config.priceInr === 0) {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count } = await admin
      .from("interviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("price_inr", 0)
      .gte("created_at", since);
    if ((count || 0) >= FREE_TEXT_PER_DAY) {
      return NextResponse.json({ error: `You've used today's ${FREE_TEXT_PER_DAY} free chat interviews. Try again tomorrow.` }, { status: 429 });
    }
  } else {
    // Only one unpaid paid-mode session at a time: unlock the last report before starting another.
    const { count } = await admin
      .from("interviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gt("price_inr", 0)
      .eq("paid", false)
      .eq("status", "completed");
    if ((count || 0) > 0) {
      return NextResponse.json({ error: "Please unlock your previous report before starting a new paid interview." }, { status: 402 });
    }
  }

  let questions;
  try {
    questions = await generateQuestions({
      targetRole: profile.target_role,
      experienceLevel: profile.experience_level,
      industry: profile.industry,
      language: profile.interview_language || "English",
      cvText: profile.cv_text,
      count: QUESTIONS_PER_INTERVIEW,
    });
  } catch (e) {
    console.error("Question generation failed", e);
    return NextResponse.json({ error: "Couldn't prepare your interview. Please try again." }, { status: 502 });
  }

  const { data, error } = await admin
    .from("interviews")
    .insert({
      user_id: user.id,
      mode,
      target_role: profile.target_role,
      questions,
      price_inr: config.priceInr,
    })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: "Couldn't start the interview." }, { status: 500 });

  return NextResponse.json({ id: data.id });
}
