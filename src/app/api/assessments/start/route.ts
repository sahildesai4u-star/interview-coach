import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminUser } from "@/lib/admin";
import { isOn } from "@/lib/switches";
import { buildEnglishItems } from "@/lib/assessments/english-content";
import { buildTypingItems } from "@/lib/assessments/typing";
import { buildCallItems } from "@/lib/assessments/call-scenarios";
import { CALL_PRACTICE_PER_DAY } from "@/lib/config";

const TYPING_PER_DAY = 10;
import { allow, tooMany } from "@/lib/rate-limit";

// A candidate starts their own spoken English test. The first one on an account is free (in total, not per period);
// every further attempt uses one paid credit. An attempt that was started but not finished is resumed, never charged twice.
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`astart:${user.id}`, 4, 60)) return tooMany();
  if (await isAdminUser(user.id)) return NextResponse.json({ error: "Admin accounts can't take tests." }, { status: 403 });
  const req = (await request.json().catch(() => ({}))) as { kind?: string; minutes?: number; lang?: string };
  if (req.kind === "call") return startCall(user.id, (user.email || "").toLowerCase(), req.lang === "hinglish" ? "hinglish" : "english");
  if (req.kind === "typing") return startTyping(user.id, (user.email || "").toLowerCase(), Number(req.minutes) || 1);
  if (!(await isOn("english_test"))) return NextResponse.json({ error: "The English test is paused for maintenance. Please try again later." }, { status: 503 });

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("blocked").eq("id", user.id).single();
  if (profile?.blocked) return NextResponse.json({ error: "Your account is on hold. Please contact support." }, { status: 403 });

  const { data: open } = await admin
    .from("assessments")
    .select("id, token")
    .eq("user_id", user.id)
    .eq("kind", "english")
    .eq("source", "self")
    .in("status", ["invited", "in_progress"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (open) return NextResponse.json({ token: open.token, resumed: true });

  const { count } = await admin.from("assessments").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("kind", "english").eq("source", "self").eq("via_credit", false);
  let viaCredit = false;
  if ((count || 0) >= 1) {
    const { data: used } = await admin.rpc("consume_english_credit", { p_user: user.id });
    if (!used) return NextResponse.json({ error: "Your free English test is used. Buy another attempt to continue.", needsPayment: true }, { status: 402 });
    viaCredit = true;
  }

  const { data: row, error } = await admin
    .from("assessments")
    .insert({ kind: "english", source: "self", user_id: user.id, email: (user.email || "").toLowerCase(), via_credit: viaCredit, items: buildEnglishItems(), expires_at: new Date(Date.now() + 7 * 86400000).toISOString() })
    .select("token")
    .single();
  if (error || !row) {
    console.error("Create English test failed", error?.message);
    if (viaCredit) await admin.rpc("add_english_credit", { p_user: user.id, p_n: 1 });
    return NextResponse.json({ error: "Couldn't start the test. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ token: row.token });
}

// The typing test is free for candidates (no AI cost), up to TYPING_PER_DAY a day. An unfinished one is resumed.
async function startTyping(userId: string, email: string, minutes: number) {
  if (!(await isOn("typing_test"))) return NextResponse.json({ error: "The typing test is paused for maintenance. Please try again later." }, { status: 503 });
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("blocked").eq("id", userId).single();
  if (profile?.blocked) return NextResponse.json({ error: "Your account is on hold. Please contact support." }, { status: 403 });
  const { data: open } = await admin.from("assessments").select("token").eq("user_id", userId).eq("kind", "typing").eq("source", "self").in("status", ["invited", "in_progress"]).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (open) return NextResponse.json({ token: open.token, resumed: true });
  const { count } = await admin.from("assessments").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", "typing").eq("source", "self").gte("created_at", new Date(Date.now() - 86400000).toISOString());
  if ((count || 0) >= TYPING_PER_DAY) return NextResponse.json({ error: `You've taken ${TYPING_PER_DAY} typing tests today. Come back tomorrow.` }, { status: 429 });
  const { data: row, error } = await admin
    .from("assessments")
    .insert({ kind: "typing", source: "self", user_id: userId, email, items: buildTypingItems(minutes), expires_at: new Date(Date.now() + 86400000).toISOString() })
    .select("token")
    .single();
  if (error || !row) {
    console.error("Create typing test failed", error?.message);
    return NextResponse.json({ error: "Couldn't start the test. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ token: row.token });
}

// Practice customer calls are free for candidates, up to CALL_PRACTICE_PER_DAY a day (each uses a little AI). An unfinished one is resumed.
async function startCall(userId: string, email: string, lang: "english" | "hinglish") {
  if (!(await isOn("call_test"))) return NextResponse.json({ error: "Call practice is paused for maintenance. Please try again later." }, { status: 503 });
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("blocked").eq("id", userId).single();
  if (profile?.blocked) return NextResponse.json({ error: "Your account is on hold. Please contact support." }, { status: 403 });
  const { data: open } = await admin.from("assessments").select("token").eq("user_id", userId).eq("kind", "call").eq("source", "self").in("status", ["invited", "in_progress"]).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (open) return NextResponse.json({ token: open.token, resumed: true });
  const { count } = await admin.from("assessments").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", "call").eq("source", "self").gte("created_at", new Date(Date.now() - 86400000).toISOString());
  if ((count || 0) >= CALL_PRACTICE_PER_DAY) return NextResponse.json({ error: `You've taken ${CALL_PRACTICE_PER_DAY} practice calls today. Come back tomorrow.` }, { status: 429 });
  const { data: row, error } = await admin
    .from("assessments")
    .insert({ kind: "call", source: "self", user_id: userId, email, items: buildCallItems(lang), expires_at: new Date(Date.now() + 86400000).toISOString() })
    .select("token")
    .single();
  if (error || !row) {
    console.error("Create call test failed", error?.message);
    return NextResponse.json({ error: "Couldn't start the test. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ token: row.token });
}
