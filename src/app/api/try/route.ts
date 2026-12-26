import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { scoreGuestTry } from "@/lib/claude";
import { tryQuestions, TRY_MAX_CHARS, TRY_MIN_CHARS } from "@/lib/guest-try";
import { channelFor } from "@/lib/traffic";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";
import { freePaused } from "@/lib/budget";

export const maxDuration = 30;

// Cost guards for visitors who haven't signed up: per visitor and for the whole site, per 24 hours.
const PER_VISITOR_PER_DAY = 4;
const SITE_PER_DAY = Number(process.env.GUEST_TRIES_PER_DAY || 300);

const Body = z.object({
  role: z.string().max(60),
  answers: z.object({ a: z.string().max(TRY_MAX_CHARS), b: z.string().max(TRY_MAX_CHARS) }),
  first: z.object({ utm_source: z.string().max(60).optional(), ref: z.string().max(300).optional() }).optional(),
});

function hashIp(ip: string) {
  const salt = process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "proveo";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (!allow(`try:${ip}`, 3, 300)) return tooMany();

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please answer both questions." }, { status: 400 });
  const { role: slug, answers, first } = parsed.data;
  const a = answers.a.trim();
  const b = answers.b.trim();
  if (a.length < TRY_MIN_CHARS || b.length < TRY_MIN_CHARS) {
    return NextResponse.json({ error: "Write at least a couple of sentences for each answer, the way you'd say it in the interview." }, { status: 400 });
  }

  if (await freePaused()) return NextResponse.json({ error: "Free tries are taking a short break. Create a free account to practise a full chat interview instead.", signup: true }, { status: 503 });
  const admin = createAdminClient();
  const ipHash = hashIp(ip);
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  // Gussa Test calls are kept in the same table ("call:…") and have their own limits.
  const [{ count: mine }, { count: all }] = await Promise.all([
    admin.from("guest_tries").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).not("role", "like", "call:%").gte("created_at", since),
    admin.from("guest_tries").select("id", { count: "exact", head: true }).not("role", "like", "call:%").gte("created_at", since),
  ]);
  if ((mine || 0) >= PER_VISITOR_PER_DAY) {
    return NextResponse.json({ error: "You've used today's free tries. Create a free account to keep practising with a full interview on your CV.", signup: true }, { status: 429 });
  }
  if ((all || 0) >= SITE_PER_DAY) {
    return NextResponse.json({ error: "Lots of people are trying this right now. Create a free account to practise a full interview instead.", signup: true }, { status: 503 });
  }

  const { role, questions } = tryQuestions(slug);
  let result: Awaited<ReturnType<typeof scoreGuestTry>>;
  try {
    result = await scoreGuestTry({
      role: role.role === "Any job" ? "an entry-level or mid-level job in India" : role.role,
      items: [
        { id: "a", question: questions[0].q, answer: a },
        { id: "b", question: questions[1].q, answer: b },
      ],
    });
  } catch (e) {
    console.error("Guest try scoring failed:", (e as Error).message);
    return NextResponse.json({ error: "We couldn't score that just now. Please try again in a minute." }, { status: 502 });
  }

  let refHost: string | null = null;
  try { refHost = first?.ref ? new URL(first.ref).hostname : null; } catch { refHost = null; }
  const overall = Math.max(0, Math.min(100, Math.round(result.overall)));
  const { data: row } = await admin
    .from("guest_tries")
    .insert({ ip_hash: ipHash, role: role.slug, score: overall, source: channelFor(first?.utm_source, refHost) })
    .select("id")
    .single();

  return NextResponse.json({
    id: row?.id ?? null,
    overall,
    summary: result.summary,
    answers: questions.map((q) => {
      const r = result.answers.find((x) => x.id === q.id);
      return { id: q.id, score: Math.max(0, Math.min(100, Math.round(r?.score ?? 0))), good: r?.good || "", fix: r?.fix || "" };
    }),
  });
}
