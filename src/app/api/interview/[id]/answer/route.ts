import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";
import { allow, tooMany } from "@/lib/rate-limit";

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

  const body = (await request.json()) as {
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

  const answers = {
    ...(interview.answers as Record<string, unknown>),
    [body.questionId]: {
      text: String(body.text || "").slice(0, 6000),
      typed: body.typed ? true : undefined,
      seconds: typeof body.seconds === "number" ? Math.round(body.seconds) : undefined,
      metrics: body.metrics && !sponsored
        ? Object.fromEntries(
            Object.entries(body.metrics)
              .filter(([k, v]) => typeof v === "number" && Number.isFinite(v) && /^[a-z_]{2,40}$/.test(k))
              .slice(0, 30),
          )
        : undefined,
    },
  };

  const update: Record<string, unknown> = { answers };
  if (sponsored) {
    const prev = Number((interview.integrity as { tab_switches?: number } | null)?.tab_switches) || 0;
    const now = Math.max(prev, Math.min(1000, Math.round(Number(body.tabSwitches) || 0)));
    update.integrity = { ...(interview.integrity || {}), tab_switches: now };
  }
  const { error } = await admin.from("interviews").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: "Couldn't save your answer." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
