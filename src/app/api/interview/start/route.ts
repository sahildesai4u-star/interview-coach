import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateQuestions } from "@/lib/claude";
import { MODES, QUESTIONS_PER_INTERVIEW, type InterviewMode } from "@/lib/config";
import { getPrices } from "@/lib/pricing";
import { isOn } from "@/lib/switches";

export const maxDuration = 60;

const FREE_TEXT_PER_DAY = 3;

export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const { mode } = (await request.json()) as { mode: InterviewMode };
  const config = MODES[mode];
  if (!config || !config.available) {
    return NextResponse.json({ error: "This interview type is coming soon." }, { status: 400 });
  }

  if ((mode === "audio" && !(await isOn("audio_interviews"))) || (mode === "video" && !(await isOn("video_interviews")))) {
    return NextResponse.json({ error: "This interview type is paused for maintenance. Please try again later." }, { status: 503 });
  }

  const price = (await getPrices()).modes[mode].price;
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("*").eq("id", user.id).single();
  if (profile?.is_admin) return NextResponse.json({ error: "Admin accounts can't take interviews." }, { status: 403 });
  if (profile?.blocked) {
    return NextResponse.json({ error: "Your account is on hold. Please contact support from the Help page." }, { status: 403 });
  }
  if (!profile?.onboarded || !profile.cv_text) {
    return NextResponse.json({ error: "Please finish your profile first." }, { status: 400 });
  }

  // Cost guards.
  if (price === 0) {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count } = await admin
      .from("interviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("price_inr", 0)
      .gte("created_at", since);
    if ((count || 0) >= FREE_TEXT_PER_DAY) {
      return NextResponse.json({ error: `You've used today's ${FREE_TEXT_PER_DAY} free chat interviews. Try an audio interview, or come back tomorrow.` }, { status: 429 });
    }
  } else {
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
    // Abandoned unpaid sessions also cost AI: allow at most 3 open paid sessions a day.
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count: open } = await admin
      .from("interviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gt("price_inr", 0)
      .eq("paid", false)
      .gte("created_at", since);
    if ((open || 0) >= 3) {
      return NextResponse.json({ error: "Please finish one of your open interviews first (see your dashboard)." }, { status: 429 });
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
      spoken: mode !== "text",
    });
  } catch (e) {
    console.error("Question generation failed", e);
    return NextResponse.json({ error: "Couldn't prepare your interview. Please try again." }, { status: 502 });
  }

  // Prepaid pack credit? Use it now so the report is unlocked automatically.
  let paid = false;
  if (price > 0) {
    const { data: used } = await admin.rpc("use_credit", { p_user: user.id, p_mode: mode });
    paid = used === true;
  }

  const { data, error } = await admin
    .from("interviews")
    .insert({
      user_id: user.id,
      mode,
      target_role: profile.target_role,
      questions,
      price_inr: price,
      paid,
    })
    .select("id")
    .single();
  if (error) {
    if (paid) await admin.rpc("add_credits", { p_user: user.id, p_mode: mode, p_n: 1 });
    return NextResponse.json({ error: "Couldn't start the interview." }, { status: 500 });
  }

  return NextResponse.json({ id: data.id });
}
