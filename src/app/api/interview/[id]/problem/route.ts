import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";
import { allow, tooMany } from "@/lib/rate-limit";
import { notifyTeam } from "@/lib/alerts";

// Problems only the browser can see. The browser sends one of these names and nothing else.
const PROBLEMS: Record<string, string> = {
  camera_blocked: "their browser didn't allow the camera or microphone",
  camera_missing: "their device has no camera or microphone we could use, or another app was using it",
  camera_analysis: "the camera analysis didn't load",
  speech: "their voice wasn't picked up (they can still type the answer)",
  no_response: "the site didn't respond while saving or scoring",
};

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (!allow(`problem:${user.id}`, 10, 600)) return tooMany();
  const { kind } = (await request.json().catch(() => ({}))) as { kind?: string };
  if (typeof kind !== "string" || !Object.hasOwn(PROBLEMS, kind)) return NextResponse.json({ ok: false }, { status: 400 });
  const { interview } = await loadOwnInterview(id, user.id);
  if (!interview) return NextResponse.json({ ok: false }, { status: 404 });
  notifyTeam(`problem:${id}:${kind}`, "Proveo: a visitor hit a problem in their interview", [
    `${user.email || "A user"} is taking ${interview.mode === "audio" ? "an audio" : interview.mode === "text" ? "a chat" : "a video"} interview, and ${PROBLEMS[kind]}.`,
    "They may still be able to carry on. If they don't finish, the next daily summary will say so.",
  ]);
  return NextResponse.json({ ok: true });
}
