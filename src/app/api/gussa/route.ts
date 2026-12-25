import { after, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { channelFor } from "@/lib/traffic";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";
import { alertTeam } from "@/lib/alerts";
import { isOn } from "@/lib/switches";
import { CALLERS, MAX_REPLIES, MAX_REPLY_CHARS, gussaBand, isCaller, isLang, type Ending, type GussaEvent, type Mark, type Seg, type TalkLine, type Turn } from "@/lib/gussa/shared";
import { HIDDEN, PANEL } from "@/lib/gussa/callers";
import { challengeCode, openCall, readChallenge, sealCall, type CallState } from "@/lib/gussa/token";
import { PANEL_BACKUP, customerTurn, debrief, inDevanagari, type Usage } from "@/lib/gussa/ai";
import { speakLine, warmVoice } from "@/lib/gussa/voice";
import { cleanSkills, nextTemper, overall, youTurns } from "@/lib/gussa/score";

// The Gussa Test: a short call with an upset AI customer, open to anyone without an account.
// What the visitor says is sent to the AI to answer and mark, and is never saved: the call travels with the browser
// as a signed token, and the database only keeps one row per call (which customer, the score, where they came from).
export const maxDuration = 60;

// Each call costs a little AI and some server time for the voice, so both have ceilings.
const PER_IP_PER_DAY = 25; // phone networks in India put many people behind one address
const SITE_PER_DAY = Number(process.env.GUSSA_CALLS_PER_DAY || 150);
// The voice runs on our own server, whose free plan has a monthly allowance. Past these, phones use their own voice.
const VOICE_PER_DAY = Number(process.env.GUSSA_VOICE_CALLS_PER_DAY || 40);
const VOICE_PER_MONTH = Number(process.env.GUSSA_VOICE_CALLS_PER_MONTH || 350);
const CALL_MINUTES = 20;

const DAY = 24 * 3600 * 1000;
const preview = process.env.VERCEL_ENV === "preview";

function hashIp(ip: string) {
  const salt = process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "proveo";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Streams events to the browser, one JSON object per line. */
function live(run: (send: (e: GussaEvent) => void) => Promise<void>) {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(ctl) {
      let open = true;
      const send = (e: GussaEvent) => {
        if (!open) return;
        try { ctl.enqueue(enc.encode(`${JSON.stringify(e)}\n`)); } catch { open = false; }
      };
      try { await run(send); } finally { open = false; try { ctl.close(); } catch { /* the visitor has gone */ } }
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}

/** Runs voice jobs one after another and sends each as soon as it is ready, in the order they were written. */
function inOrder() {
  let tail: Promise<void> = Promise.resolve();
  return { add: (job: () => Promise<void>) => { tail = tail.then(job); return tail; }, done: () => tail };
}

/** Hindi needs Devanagari to sound right, so a line that came back in Latin letters is respelled first. */
async function voiceLine(on: boolean, text: string, lang: CallState["lang"], o: { sid: number; speed: number; rate: 16000 | 24000 }) {
  if (!on) return null;
  const hi = lang === "hinglish";
  const say = hi && !/[\u0900-\u097F]{2}/.test(text) ? await inDevanagari(text).catch(() => "") : text;
  return say ? speakLine(say, { ...o, lang: hi ? "hi" : "en" }) : null;
}

const log = (what: string, usage: Usage, voice: number) => console.info(`gussa ${what}`, JSON.stringify({ ...usage, voice: Math.round(voice * 10) / 10 }));

export async function POST(request: Request) {
  const ip = clientIp(request);
  const b = (await request.json().catch(() => ({}))) as { a?: string; caller?: unknown; lang?: unknown; token?: unknown; text?: unknown; typed?: unknown; cut?: unknown; slow?: unknown; against?: unknown; first?: { utm_source?: string; ref?: string } };

  if (b.a === "start") return start(ip, b);
  const s = openCall(b.token);
  if (!s) return bad("This call has expired. Please pick up a new one.", 410);
  if (b.a === "turn") return turn(ip, s, b);
  if (b.a === "finish") return finish(ip, s);
  return bad("Unknown step.");
}

async function start(ip: string, b: { caller?: unknown; lang?: unknown; against?: unknown; first?: { utm_source?: string; ref?: string } }) {
  if (!allow(`gussa:${ip}`, 8, 300)) return tooMany();
  if (!isCaller(b.caller) || !isLang(b.lang)) return bad("Unknown caller.");
  if (!(await isOn("gussa_test"))) return bad("The Gussa Test is taking a short break. Please come back soon.", 503);

  const admin = createAdminClient();
  const ipHash = hashIp(ip);
  const count = (days: number, mine = false) => {
    const q = admin.from("guest_tries").select("id", { count: "exact", head: true }).like("role", "call:%").gte("created_at", new Date(Date.now() - days * DAY).toISOString());
    return mine ? q.eq("ip_hash", ipHash) : q;
  };
  const [{ count: mine }, { count: today }, { count: month }] = await Promise.all([count(1, true), count(1), count(30)]);
  if ((mine || 0) >= PER_IP_PER_DAY) return bad("That's a lot of angry customers for one day. The line opens again tomorrow.", 429);
  if ((today || 0) >= SITE_PER_DAY) return bad("Every line is busy today. The phone rings again tomorrow.", 503);

  let refHost: string | null = null;
  try { refHost = b.first?.ref ? new URL(String(b.first.ref).slice(0, 300)).hostname : null; } catch { refHost = null; }
  const role = `call:${b.caller}:${b.lang === "hinglish" ? "hi" : "en"}${readChallenge(b.against) ? ":challenge" : ""}`;
  const { data: row, error } = await admin.from("guest_tries").insert({ ip_hash: ipHash, role, source: channelFor(typeof b.first?.utm_source === "string" ? b.first.utm_source.slice(0, 60) : null, refHost) }).select("id").single();
  if (error) console.error("Gussa call not counted:", error.message);

  const caller = CALLERS[b.caller];
  const voice = (today || 0) < VOICE_PER_DAY && (month || 0) < VOICE_PER_MONTH;
  if (voice) after(async () => { await warmVoice(); }); // ready by the time the customer has finished shouting
  const state: CallState = {
    v: 1, id: row?.id ?? null, caller: b.caller, lang: b.lang, ended: null, voice, exp: Date.now() + CALL_MINUTES * 60_000,
    turns: [{ who: "them", text: caller.opening[b.lang].join(" "), temper: caller.start }],
  };
  return NextResponse.json({ token: sealCall(state), voice });
}

async function turn(ip: string, s: CallState, b: { text?: unknown; typed?: unknown; cut?: unknown; slow?: unknown }) {
  if (!allow(`gussa-turn:${ip}`, 40, 300)) return tooMany();
  if (s.ended) return bad("This call has ended.", 409);
  const text = String(b.text || "").replace(/\s+/g, " ").trim().slice(0, MAX_REPLY_CHARS);
  if (!text) return bad("Say something first.");
  const now = s.turns.at(-1)!.temper;
  const turns: Turn[] = [...s.turns, { who: "you", text, temper: now, ...(b.typed ? { typed: true as const } : {}) }];
  const replies = youTurns(turns).length;
  const h = HIDDEN[s.caller];

  return live(async (send) => {
    const voice = inOrder();
    let temper = now, seconds = 0;
    const segs: Seg[] = [];
    try {
      const r = await customerTurn({
        caller: s.caller, lang: s.lang, turns, temper: now, replies, cut: Boolean(b.cut), slow: Boolean(b.slow),
        onMood: (t, why) => { temper = nextTemper(now, t); send({ k: "mood", temper, why: why.slice(0, 60) }); },
        onSeg: (seg) => {
          if (segs.length >= 4 || !seg.say?.trim() || !seg.show?.trim()) return;
          segs.push(seg);
          void voice.add(async () => {
            const heat = Math.max(0, Math.min(1, (temper - 25) / 60));
            const v = await voiceLine(s.voice, seg.say, s.lang, { sid: h.voice.sid, speed: h.voice.slow + (h.voice.fast - h.voice.slow) * heat, rate: 16000 });
            seconds += v?.seconds || 0;
            send({ k: "seg", seg, ...(v ? { audio: v.audio, rate: v.rate } : {}) });
          });
        },
      });
      const heard = r.latin?.trim();
      // Hinglish comes back from the phone in Devanagari; the marked-up sheet reads better in the script people type in.
      if (heard && s.lang === "hinglish" && /[\u0900-\u097F]/.test(text) && !/[\u0900-\u097F]/.test(heard)) turns[turns.length - 1].text = heard.slice(0, MAX_REPLY_CHARS);
      let ended: Ending | null = r.ended === "no" ? null : r.ended;
      if (ended === "settled" && temper > 55) ended = null; // he can't be settled and still angry
      if (!ended && replies >= MAX_REPLIES) ended = "turns";
      const next: CallState = { ...s, ended, turns: [...turns, { who: "them", text: segs.map((x) => x.show).join(" "), temper }] };
      await voice.done();
      send({ k: "end", token: sealCall(next), ended, ...(turns.at(-1)!.text !== text ? { heard: turns.at(-1)!.text } : {}), left: MAX_REPLIES - replies, ...(preview ? { x: { ...r.usage, voice: seconds } } : {}) });
      log("turn", r.usage, seconds);
    } catch (e) {
      console.error("Gussa turn failed:", (e as Error).message);
      alertTeam("AI step failed: gussa turn", (e as Error).message);
      await voice.done();
      send({ k: "error", message: "The line dropped for a second. Say that again." });
    }
  });
}

async function finish(ip: string, s: CallState) {
  if (!allow(`gussa-end:${ip}`, 12, 300)) return tooMany();
  const you = youTurns(s.turns);
  if (!you.length) return bad("Say at least one thing before you hang up.");
  const start = CALLERS[s.caller].start, final = s.turns.at(-1)!.temper;
  const how = { settled: "the customer was satisfied and said bye", hungup: "the customer hung up", turns: "time ran out and the customer closed the call", you: "the candidate ended the call", care: "the call was stopped" }[s.ended || "you"];

  return live(async (send) => {
    const voice = inOrder();
    const marks: Mark[] = [];
    let marksSent = false, seconds = 0;
    const lineAt = (n: number) => s.turns.indexOf(you[Math.max(0, Math.min(you.length - 1, n - 1))]);
    const sendMarks = () => { if (!marksSent) { marksSent = true; send({ k: "marks", marks, turns: s.turns }); } };
    try {
      const run = (model?: string) => debrief({
        model, caller: s.caller, lang: s.lang, turns: s.turns, ended: how,
        onMark: (m) => {
          const at = lineAt(m.turn), t = s.turns[at]?.text || "";
          const found = t.toLowerCase().indexOf(String(m.quote || "").toLowerCase().trim());
          // A mark must sit on words they really said; keep its place in the list so the talk still points at the right one.
          marks.push({ turn: at, quote: found >= 0 && m.quote.trim() ? t.slice(found, found + m.quote.trim().length) : "", kind: m.kind === "good" ? "good" : "fix", note: String(m.note || "").slice(0, 60) });
        },
        onTalk: (l) => {
          sendMarks();
          if (!l.say?.trim() || !l.show?.trim()) return;
          const line: TalkLine = { who: l.who === "arvind" ? "arvind" : "meera", mark: marks[l.mark] ? l.mark : -1, seg: { say: l.say, show: l.show } };
          void voice.add(async () => {
            const p = PANEL[line.who];
            const v = await voiceLine(s.voice, l.say, s.lang, { sid: p.sid, speed: p.speed, rate: 24000 });
            seconds += v?.seconds || 0;
            send({ k: "talk", line, ...(v ? { audio: v.audio, rate: v.rate } : {}) });
          });
        },
      });
      const r = await run().catch((e: Error) => {
        if (marksSent) throw e; // they have already started talking
        console.warn("Gussa debrief: using the backup model:", e.message);
        marks.length = 0;
        return run(PANEL_BACKUP);
      });
      sendMarks();
      await voice.done();
      const skills = cleanSkills(r.scores);
      const score = overall(skills, start, final, you.length);
      const said = s.turns[lineAt(r.better?.turn)]?.text || "";
      send({
        k: "result",
        result: {
          score, band: gussaBand(score), skills, start, final, replies: you.length,
          verdict: String(r.verdict || "").slice(0, 260), fix: String(r.fix || "").slice(0, 200),
          better: r.better?.try?.trim() ? { said: said.slice(0, 220), try: r.better.try.slice(0, 320) } : null,
          code: challengeCode({ caller: s.caller, lang: s.lang, score, final, start, replies: you.length }),
        },
        ...(preview ? { x: { ...r.usage, voice: seconds } } : {}),
      });
      log("debrief", r.usage, seconds);
      if (s.id) after(async () => { await createAdminClient().from("guest_tries").update({ score }).eq("id", s.id!).is("score", null); });
    } catch (e) {
      console.error("Gussa debrief failed:", (e as Error).message);
      if (!preview) alertTeam("AI step failed: gussa debrief", (e as Error).message);
      await voice.done();
      send({ k: "error", message: "We couldn't hear the interviewers properly. Try once more." });
    }
  });
}
