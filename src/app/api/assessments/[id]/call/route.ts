import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow, tooMany } from "@/lib/rate-limit";
import { customerReply } from "@/lib/claude";
import {
  CALL_MAX_TURNS,
  CALL_MINUTES,
  CALL_TURN_MAX_CHARS,
  LANGUAGE_OPTIONS,
  SHIFT_OPTIONS,
  readAnswers,
  scenarioById,
  type Availability,
  type CallItems,
  type CallLog,
} from "@/lib/assessments/call-scenarios";

export const maxDuration = 30;

// The customer call test, step by step. [id] is the secret token from the test link.
// Everything said in a call is kept on the server as it happens, so the transcript that gets scored is the
// one the AI customer actually answered, not something the browser sends at the end.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: token } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!/^[0-9a-f]{64}$/.test(token)) return NextResponse.json({ error: "This link isn't valid." }, { status: 404 });
  if (!allow(`call:${user.id}`, 30, 60)) return tooMany();

  const admin = createAdminClient();
  const { data: a } = await admin.from("assessments").select("id, kind, user_id, status, items, answers, started_at").eq("token", token).maybeSingle();
  if (!a || a.kind !== "call" || a.user_id !== user.id) return NextResponse.json({ error: "This test isn't yours." }, { status: 403 });
  if (a.status !== "in_progress") return NextResponse.json({ error: a.status === "completed" ? "This test was already submitted." : "Start the test first." }, { status: 409 });
  if (a.started_at && Date.now() > new Date(a.started_at).getTime() + (CALL_MINUTES + 5) * 60_000) {
    return NextResponse.json({ error: "The time for this test has run out. Please submit it now." }, { status: 410 });
  }

  const items = a.items as CallItems;
  const answers = readAnswers(a.answers);
  const body = (await request.json().catch(() => ({}))) as { action?: string; availability?: Partial<Availability>; call?: number; text?: string; typed?: boolean };

  if (body.action === "availability") {
    const v = body.availability || {};
    const one = <T extends readonly string[]>(opts: T, x: unknown) => (opts as readonly string[]).includes(String(x)) ? String(x) : "";
    const availability: Availability = {
      night: one(SHIFT_OPTIONS.night, v.night),
      rotational: one(SHIFT_OPTIONS.rotational, v.rotational),
      joining: one(SHIFT_OPTIONS.joining, v.joining),
      location: String(v.location || "").replace(/\s+/g, " ").trim().slice(0, 80),
      pay: Number.isFinite(Number(v.pay)) && Number(v.pay) > 0 ? Math.min(500000, Math.round(Number(v.pay))) : null,
      languages: (Array.isArray(v.languages) ? v.languages : []).map(String).filter((l) => (LANGUAGE_OPTIONS as readonly string[]).includes(l)).slice(0, 11),
    };
    if (!availability.night || !availability.rotational || !availability.joining || !availability.location) {
      return NextResponse.json({ error: "Please answer every question." }, { status: 400 });
    }
    await admin.from("assessments").update({ answers: { ...answers, availability } }).eq("id", a.id).eq("status", "in_progress");
    return NextResponse.json({ ok: true });
  }

  const idx = Number(body.call);
  if (!Number.isInteger(idx) || idx < 0 || idx >= items.scenarios.length) return NextResponse.json({ error: "Unknown call." }, { status: 400 });
  if (!answers.availability) return NextResponse.json({ error: "Please answer the availability questions first." }, { status: 409 });
  const scenario = scenarioById(items.scenarios[idx]);
  if (!scenario) return NextResponse.json({ error: "Unknown call." }, { status: 400 });
  // Calls are taken in order: the next one opens once the one before has ended.
  const calls: CallLog[] = [...(answers.calls || [])];
  for (let i = 0; i < idx; i++) if (!calls[i]?.ended) return NextResponse.json({ error: "Finish the call before this one first." }, { status: 409 });
  const log: CallLog = calls[idx] && calls[idx].scenario === scenario.id ? { ...calls[idx], turns: [...calls[idx].turns] } : { scenario: scenario.id, turns: [{ who: "customer", text: scenario.opening[items.lang] || scenario.opening.english }], ended: null };
  if (log.ended) return NextResponse.json({ error: "This call has ended.", ended: true }, { status: 409 });

  if (body.action === "end") {
    log.ended = "agent";
    calls[idx] = log;
    await admin.from("assessments").update({ answers: { ...answers, calls } }).eq("id", a.id).eq("status", "in_progress");
    return NextResponse.json({ ok: true, ended: true });
  }
  if (body.action !== "turn") return NextResponse.json({ error: "Unknown step." }, { status: 400 });

  const text = String(body.text || "").replace(/\s+/g, " ").trim().slice(0, CALL_TURN_MAX_CHARS);
  log.turns.push({ who: "agent", text, ...(body.typed ? { typed: true } : {}) });
  const agentTurns = log.turns.filter((t) => t.who === "agent").length;
  const lastChance = agentTurns >= CALL_MAX_TURNS;
  let reply;
  try {
    reply = await customerReply({ company: scenario.company, persona: scenario.persona, lang: items.lang, turns: log.turns, lastChance });
  } catch (e) {
    console.error("Customer reply failed", (e as Error).message);
    return NextResponse.json({ error: "The line dropped for a moment. Please say that again." }, { status: 502 });
  }
  const line = String(reply.reply || "").replace(/\s+/g, " ").trim().slice(0, 400) || "Sorry, I couldn't hear you clearly. Can you say that again?";
  log.turns.push({ who: "customer", text: line });
  if (reply.ended || lastChance) log.ended = lastChance && !reply.ended ? "turns" : "customer";
  calls[idx] = log;
  const { error } = await admin.from("assessments").update({ answers: { ...answers, calls } }).eq("id", a.id).eq("status", "in_progress");
  if (error) return NextResponse.json({ error: "Couldn't save that. Please say it again." }, { status: 500 });
  return NextResponse.json({ reply: line, ended: Boolean(log.ended), turnsLeft: Math.max(0, CALL_MAX_TURNS - agentTurns) });
}
