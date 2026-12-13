import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { scoreEnglish } from "@/lib/assessments/english-score";
import { APT_MINUTES, scoreAptitude } from "@/lib/assessments/aptitude-bank";
import type { EnglishItem } from "@/lib/assessments/english-content";
import { scoreTyping, type TypingItems } from "@/lib/assessments/typing";
import { scoreCall } from "@/lib/assessments/call-score";
import { readAnswers, type CallItems } from "@/lib/assessments/call-scenarios";

export const maxDuration = 60;

// Scores a finished test. [id] is the secret token from the test link. A test can be submitted once.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: token } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!/^[0-9a-f]{64}$/.test(token)) return NextResponse.json({ error: "This link isn't valid." }, { status: 404 });

  const admin = createAdminClient();
  const { data: a } = await admin.from("assessments").select("id, kind, source, user_id, status, items, answers, expires_at, started_at").eq("token", token).maybeSingle();
  if (!a || a.user_id !== user.id) return NextResponse.json({ error: "This test isn't yours." }, { status: 403 });
  if (a.status === "completed") return NextResponse.json({ error: "This test was already submitted." }, { status: 409 });
  if (a.status !== "in_progress") return NextResponse.json({ error: "Start the test first." }, { status: 409 });

  // Time limits: the link's expiry (with an hour's grace for someone mid-test), and the test's own timer.
  // The page submits by itself when its timer ends, so honest candidates are never caught by this.
  const now = Date.now();
  if (a.expires_at && now > new Date(a.expires_at).getTime() + 3600_000) return NextResponse.json({ error: "This test link has expired." }, { status: 410 });
  const allowedMin = a.kind === "aptitude" ? APT_MINUTES + 5 : a.kind === "typing" ? ((a.items as TypingItems).minutes || 1) + 2 : 60;
  // The call test's transcript is kept on the server as it happens, so a late submit can't add anything: it is always scored.
  if (a.kind !== "call" && a.started_at && now > new Date(a.started_at).getTime() + allowedMin * 60_000) {
    return NextResponse.json({ error: "The time for this test has run out, so it can't be submitted. Contact whoever sent it if you need another attempt." }, { status: 410 });
  }

  const body = (await request.json().catch(() => ({}))) as { answers?: Record<string, unknown> };
  const raw = body.answers && typeof body.answers === "object" ? body.answers : {};

  // Claim it first so a double submit can't score (and spend AI tokens) twice.
  const { data: claimed } = await admin.from("assessments").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", a.id).eq("status", "in_progress").select("id");
  if (!claimed?.length) return NextResponse.json({ error: "This test was already submitted." }, { status: 409 });

  try {
    let result;
    let stored: Record<string, unknown>;
    if (a.kind === "call") {
      const answers = readAnswers(a.answers);
      result = await scoreCall(a.items as CallItems, answers);
      stored = answers;
    } else if (a.kind === "typing") {
      // Time used comes from the server's clock (since the test started), never from the browser.
      const typed = String((raw as { typed?: unknown }).typed ?? "").slice(0, 8000);
      const secondsUsed = a.started_at ? (Date.now() - new Date(a.started_at).getTime()) / 1000 : 60;
      result = scoreTyping(a.items as TypingItems, typed, secondsUsed);
      stored = { typed };
    } else if (a.kind === "english") {
      const answers: Record<string, string> = {};
      for (const [k, v] of Object.entries(raw)) answers[k] = String(v ?? "").slice(0, 2500);
      result = await scoreEnglish(a.items as EnglishItem[], answers);
      stored = answers;
    } else {
      const answers: Record<string, number | null> = {};
      for (const [k, v] of Object.entries(raw)) answers[k] = typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 3 ? v : null;
      result = scoreAptitude(a.items as string[], answers);
      stored = answers;
    }
    const { error: saveErr } = await admin.from("assessments").update({ answers: stored, result, score: result.overall }).eq("id", a.id);
    if (saveErr) throw new Error(`Saving the result failed: ${saveErr.message}`);
    return NextResponse.json({ ok: true, source: a.source, result: a.source === "self" ? result : null });
  } catch (e) {
    console.error("Scoring failed", (e as Error).message);
    // Put it back so the person can submit again; nothing is lost on their side.
    await admin.from("assessments").update({ status: "in_progress", completed_at: null }).eq("id", a.id);
    return NextResponse.json({ error: "We couldn't score your test just now. Please press Submit again." }, { status: 502 });
  }
}
