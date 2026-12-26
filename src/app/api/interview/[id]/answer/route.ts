import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";
import { allow, tooMany } from "@/lib/rate-limit";
import { notifyTeam } from "@/lib/alerts";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`answer:${user.id}`, 40, 60)) return tooMany();

  const { admin, interview } = await loadOwnInterview(id, user.id);
  if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  if (interview.status !== "in_progress") {
    return NextResponse.json({ error: "This interview is already finished." }, { status: 400 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    questionId: string;
    text: string;
    seconds?: number;
    metrics?: Record<string, number | string>;
    tabSwitches?: number;
    typed?: boolean;
  };
  const valid = (interview.questions as { id: string }[]).some((q) => q.id === body.questionId);
  if (!valid) return NextResponse.json({ error: "Unknown question." }, { status: 400 });

  // Employer-sponsored interviews: one attempt per answer, and NO delivery or body-language metrics are stored,
  // because this result goes to an employer (only the words are kept).
  const sponsored = Boolean(interview.org_id);
  if (sponsored && (interview.answers as Record<string, { text?: string }>)[body.questionId]?.text) {
    return NextResponse.json({ error: "This answer is already saved." }, { status: 409 });
  }

  const answer = {
    text: String(body.text || "").slice(0, 6000),
    typed: body.typed ? true : undefined,
    seconds: typeof body.seconds === "number" && Number.isFinite(body.seconds) ? Math.max(0, Math.min(3600, Math.round(body.seconds))) : undefined,
    metrics: body.metrics && !sponsored
      ? Object.fromEntries(
          Object.entries(body.metrics)
            .filter(([k, v]) => typeof v === "number" && Number.isFinite(v) && /^[a-z_]{2,40}$/.test(k))
            .slice(0, 30),
        )
      : undefined,
  };
  const tabSwitches = sponsored ? Math.max(0, Math.min(1000, Math.round(Number(body.tabSwitches) || 0))) : null;
  // One atomic merge in the database, so two answers saved at once never overwrite each other.
  const { data: saved, error } = await admin.rpc("save_interview_answer", {
    p_id: id,
    p_qid: body.questionId,
    p_answer: JSON.parse(JSON.stringify(answer)),
    p_once: sponsored,
    p_tab_switches: tabSwitches,
  });
  if (error) {
    console.error("Saving answer failed", error.message);
    notifyTeam(`answer:${id}`, "Proveo: a visitor's interview answer couldn't be saved", [
      `${user.email || "A user"} is taking ${interview.mode === "audio" ? "an audio" : interview.mode === "text" ? "a chat" : "a video"} interview and an answer couldn't be saved. They were asked to try again.`,
    ]);
    return NextResponse.json({ error: "Couldn't save your answer." }, { status: 500 });
  }
  if (saved !== true) return NextResponse.json({ error: sponsored ? "This answer is already saved." : "This interview is no longer open." }, { status: 409 });
  return NextResponse.json({ ok: true });
}
