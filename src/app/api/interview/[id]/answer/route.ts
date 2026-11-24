import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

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
  };
  const valid = (interview.questions as { id: string }[]).some((q) => q.id === body.questionId);
  if (!valid) return NextResponse.json({ error: "Unknown question." }, { status: 400 });

  const answers = {
    ...(interview.answers as Record<string, unknown>),
    [body.questionId]: {
      text: String(body.text || "").slice(0, 6000),
      seconds: typeof body.seconds === "number" ? Math.round(body.seconds) : undefined,
      metrics: body.metrics
        ? Object.fromEntries(
            Object.entries(body.metrics)
              .filter(([k, v]) => typeof v === "number" && Number.isFinite(v) && /^[a-z_]{2,40}$/.test(k))
              .slice(0, 30),
          )
        : undefined,
    },
  };

  const { error } = await admin.from("interviews").update({ answers }).eq("id", id);
  if (error) return NextResponse.json({ error: "Couldn't save your answer." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
