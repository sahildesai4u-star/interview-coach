import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateQuestions } from "@/lib/claude";
import { MODES, QUESTIONS_PER_INTERVIEW, type InterviewMode } from "@/lib/config";
import { getPrices } from "@/lib/pricing";
import { isOn } from "@/lib/switches";
import { allow, tooMany } from "@/lib/rate-limit";
import { notifyTeam } from "@/lib/alerts";

export const maxDuration = 120;

const FREE_TEXT_PER_DAY = 3;

export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`istart:${user.id}`, 4, 60)) return tooMany();

  const { mode } = (await request.json().catch(() => ({}))) as { mode: InterviewMode };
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
    // A prepaid report (pack credit or an active Week Pass) can always start a new interview.
    const p = profile as { credits_audio?: number; credits_video?: number; pass_reports?: number; pass_until?: string | null };
    const hasPrepaid =
      (mode === "audio" ? (p.credits_audio || 0) > 0 : (p.credits_video || 0) > 0) ||
      ((p.pass_reports || 0) > 0 && !!p.pass_until && new Date(p.pass_until).getTime() > Date.now());
    const { count } = await admin
      .from("interviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gt("price_inr", 0)
      .eq("paid", false)
      .eq("status", "completed");
    if (!hasPrepaid && (count || 0) > 0) {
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

  // Prepaid pack credit or pass? Use it now so the report is unlocked automatically.
  let paid = false;
  if (price > 0) {
    const { data: used } = await admin.rpc("use_credit", { p_user: user.id, p_mode: mode });
    paid = used === true;
  }

  // A failed start leaves no interview behind, so this email is the only trace the team would see.
  const failed = () =>
    notifyTeam(`start:${user.id}`, "Proveo: a visitor couldn't start an interview", [
      `${profile.full_name || "A user"} (${user.email || "no email"}) tried to start ${mode === "audio" ? "an audio" : mode === "text" ? "a chat" : "a video"} interview and it failed.`,
      "Any credit they used has been returned.",
    ]);

  // Claim the interview row BEFORE the slow AI call, so parallel requests see it in the daily limits above.
  const { data, error } = await admin
    .from("interviews")
    .insert({ user_id: user.id, mode, target_role: profile.target_role, questions: [], price_inr: price, paid })
    .select("id")
    .single();
  if (error || !data) {
    if (paid) await admin.rpc("refund_credit", { p_user: user.id, p_mode: mode });
    console.error("Create interview failed", error?.message);
    failed();
    return NextResponse.json({ error: "Couldn't start the interview." }, { status: 500 });
  }

  const giveBack = async () => {
    await admin.from("interviews").delete().eq("id", data.id);
    if (paid) await admin.rpc("refund_credit", { p_user: user.id, p_mode: mode });
  };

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
    await giveBack();
    failed();
    return NextResponse.json({ error: "Couldn't prepare your interview. Please try again." }, { status: 502 });
  }

  const { error: qErr } = await admin.from("interviews").update({ questions }).eq("id", data.id);
  if (qErr) {
    console.error("Saving questions failed", qErr.message);
    await giveBack();
    failed();
    return NextResponse.json({ error: "Couldn't start the interview." }, { status: 500 });
  }

  return NextResponse.json({ id: data.id });
}
