import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";
import { allow, tooMany } from "@/lib/rate-limit";
import { serverTranscribeEnabled, transcribeAudio, TRANSCRIBE_MAX_BYTES, TRANSCRIBE_MAX_PER_INTERVIEW } from "@/lib/transcribe";

export const maxDuration = 60;

// Fallback only: the browser sends one answer's audio here when its own live captions caught nothing.
// The audio is passed straight to the transcription provider and is never stored or logged.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!serverTranscribeEnabled()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  if (!allow(`transcribe:${user.id}`, 6, 60)) return tooMany();

  const { admin, interview } = await loadOwnInterview(id, user.id);
  if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  if (interview.status !== "in_progress") return NextResponse.json({ error: "This interview is already finished." }, { status: 400 });
  if (interview.mode === "text") return NextResponse.json({ error: "Chat interviews are typed." }, { status: 400 });

  const used = Number((interview.integrity as { transcriptions?: number } | null)?.transcriptions) || 0;
  if (used >= TRANSCRIBE_MAX_PER_INTERVIEW) return NextResponse.json({ error: "Too many attempts. Please type your answer." }, { status: 429 });

  let file: FormDataEntryValue | null = null;
  try {
    file = (await request.formData()).get("audio");
  } catch {
    return NextResponse.json({ error: "Couldn't read the recording." }, { status: 400 });
  }
  if (!(file instanceof Blob) || file.size < 800 || file.size > TRANSCRIBE_MAX_BYTES) {
    return NextResponse.json({ error: "The recording was empty or too large." }, { status: 400 });
  }
  const type = file.type || "audio/webm";
  if (!/^(audio|video)\//.test(type)) return NextResponse.json({ error: "Unsupported recording." }, { status: 400 });
  const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";

  // Count the attempt first (atomically) so a failing provider can't be hammered and parallel calls can't skip the limit.
  const { data: counted } = await admin.rpc("count_transcription", { p_id: id, p_max: TRANSCRIBE_MAX_PER_INTERVIEW });
  if (counted !== true) return NextResponse.json({ error: "Too many attempts. Please type your answer." }, { status: 429 });

  try {
    const text = await transcribeAudio(file, `answer.${ext}`);
    return NextResponse.json({ text: text.slice(0, 6000) });
  } catch (e) {
    console.error("Transcription failed", (e as Error).message);
    return NextResponse.json({ error: "Couldn't transcribe the recording." }, { status: 502 });
  }
}
