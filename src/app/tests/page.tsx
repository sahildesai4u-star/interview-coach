import { ScoreRing, PageHeader, Icon, type IconName } from "@/components/ui";
import ShareScore from "@/components/share-score";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminUser } from "@/lib/admin";
import { isOn } from "@/lib/switches";
import { getPrices } from "@/lib/pricing";
import PayButton from "@/components/pay-button";
import StartEnglish from "./start-button";
import StartTyping from "./start-typing";
import StartCall from "./start-call";
import { CALL_PRACTICE_PER_DAY } from "@/lib/config";

export const metadata: Metadata = { title: "Tests · Proveo" };
export const dynamic = "force-dynamic";

export default async function TestsPage() {
  const { user } = await getUser();
  if (!user) redirect("/login?next=/tests");
  if (await isAdminUser(user.id)) redirect("/admin");

  const admin = createAdminClient();
  const [on, prices, { data: profile }, { data: mine }, typingOn, { data: typingRows }, callOn, { data: callRows }] = await Promise.all([
    isOn("english_test"),
    getPrices(),
    admin.from("profiles").select("english_credits").eq("id", user.id).single(),
    admin.from("assessments").select("token, status, score, result, via_credit, created_at, completed_at").eq("user_id", user.id).eq("kind", "english").eq("source", "self").order("created_at", { ascending: false }).limit(20),
    isOn("typing_test"),
    admin.from("assessments").select("token, status, result, created_at, completed_at, expires_at").eq("user_id", user.id).eq("kind", "typing").eq("source", "self").order("created_at", { ascending: false }).limit(20),
    isOn("call_test"),
    admin.from("assessments").select("token, status, score, result, created_at, completed_at, expires_at").eq("user_id", user.id).eq("kind", "call").eq("source", "self").order("created_at", { ascending: false }).limit(20),
  ]);
  type CallRes = { verdict: string; lang: string };
  const callDone = (callRows || []).filter((r) => r.status === "completed" && r.result);
  const callOpen = (callRows || []).find((r) => r.status !== "completed" && new Date(r.expires_at) > new Date());
  type TypingRes = { net_wpm: number; accuracy: number; band: string; minutes: number };
  const typingDone = (typingRows || []).filter((r) => r.status === "completed" && r.result);
  const typingOpen = (typingRows || []).find((r) => r.status !== "completed" && new Date(r.expires_at) > new Date());
  const bestTyping = typingDone.map((r) => r.result as TypingRes).sort((a, b) => b.net_wpm - a.net_wpm)[0];
  const rows = mine || [];
  const open = rows.find((r) => r.status !== "completed");
  const freeUsed = rows.some((r) => !r.via_credit);
  const credits = profile?.english_credits || 0;
  const done = rows.filter((r) => r.status === "completed");

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Spoken English test" title="How good is your spoken English?" sub="About 8 minutes: read aloud, listen and repeat, and answer two short questions. Get a score out of 100, your band and what to work on." actions={<Link href="/verified" className="btn-ghost">Get Proveo Verified</Link>} />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <div className="flex items-center gap-6 rounded-[14px] bg-ink p-7 text-white">
          <ScoreRing value={done[0]?.score ?? null} size={120} dark label="Latest" />
          <div>
            <p className="hand -rotate-1 text-lg text-accent">your band</p>
            <p className="mt-1 text-3xl font-bold">{(done[0]?.result as { band?: string } | null)?.band || "Not tested yet"}</p>
            <p className="mt-1 text-sm text-white/70">{done.length ? `${done.length} test${done.length === 1 ? "" : "s"} taken` : "Your first test is free"}</p>
            {done[0]?.score != null && (
              <ShareScore kind="english" id={done[0].token} text={`My spoken English score is ${done[0].score}/100.`} className="mt-3 inline-flex items-center gap-2 rounded-[10px] bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25" />
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {([["book", "Read aloud", "3 sentences"], ["ear", "Listen and repeat", "3 sentences"], ["speak", "Speak", "2 short questions"]] as [IconName, string, string][]).map(([i, t, d]) => (
            <div key={t} className="rounded-[14px] border border-line bg-surface p-4"><Icon name={i} className="h-6 w-6 text-ink" /><p className="mt-3 text-sm font-semibold">{t}</p><p className="text-xs text-muted">{d}</p></div>
          ))}
        </div>
      </div>
      <section className="card space-y-3">
        {!on ? (
          <p className="text-sm text-muted">The English test is paused for maintenance. Please try again later.</p>
        ) : open ? (
          <>
            <p className="text-sm">You have a test in progress.</p>
            <Link href={`/test/${open.token}`} className="btn-primary">Continue your test</Link>
          </>
        ) : !freeUsed ? (
          <>
            <p className="text-sm"><b>Your first English test is free.</b> You get one free test per account.</p>
            <StartEnglish label="Take my free test" />
          </>
        ) : credits > 0 ? (
          <>
            <p className="text-sm">You have <b>{credits}</b> paid attempt{credits === 1 ? "" : "s"} left.</p>
            <StartEnglish label="Start a test" />
          </>
        ) : (
          <>
            <p className="text-sm">You&apos;ve used your free test. Another attempt costs ₹{prices.englishTest.price}{prices.englishTest.price < prices.englishTest.full ? ` (was ₹${prices.englishTest.full})` : ""}.</p>
            <PayButton body={{ englishTest: true }} label={`Buy 1 more attempt · ₹${prices.englishTest.price}`} />
          </>
        )}
        <p className="text-xs text-muted">Use Chrome, Edge or Safari in a quiet place and allow the microphone. Tests an employer sends you are separate and free for you.</p>
      </section>

      <section className="card space-y-4" id="typing">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-muted">Typing test · free</p>
            <h2 className="mt-1 font-serif text-2xl font-bold">How fast and accurately do you type?</h2>
            <p className="mt-1 text-sm text-muted">Type a short workplace passage on your keyboard. You get words per minute and accuracy, the two numbers data entry, back-office and BPO roles ask for.</p>
          </div>
          {bestTyping && (
            <div className="rounded-2xl bg-deep px-5 py-3 text-center">
              <p className="text-xs text-muted">Your best</p>
              <p className="font-serif text-3xl font-bold">{bestTyping.net_wpm}<span className="text-sm text-muted"> wpm</span></p>
              <p className="text-xs text-muted">{bestTyping.accuracy}% accuracy · {bestTyping.band}</p>
            </div>
          )}
        </div>
        {!typingOn ? (
          <p className="text-sm text-muted">The typing test is paused for maintenance. Please try again later.</p>
        ) : typingOpen ? (
          <Link href={`/test/${typingOpen.token}`} className="btn-primary">Continue your typing test</Link>
        ) : (
          <StartTyping />
        )}
        <p className="text-xs text-muted">Use a laptop or desktop keyboard. Copy and paste is switched off. Free, up to 10 tests a day.</p>
        {typingDone.length > 0 && (
          <ul className="divide-y divide-line border-t border-line text-sm">
            {typingDone.slice(0, 5).map((r) => {
              const t = r.result as TypingRes;
              return (
                <li key={r.token} className="flex items-center justify-between gap-3 py-2">
                  <span>{new Date(r.completed_at || r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {t.minutes} min</span>
                  <span className="font-semibold">{t.net_wpm} wpm <span className="font-normal text-muted">{t.accuracy}% accuracy</span></span>
                  <Link href={`/test/${r.token}`} className="text-brand">View</Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card space-y-4" id="call">
        <div>
          <p className="text-sm font-semibold text-muted">Customer call practice · free · new</p>
          <h2 className="mt-1 font-serif text-2xl font-bold">Can you handle a real customer call?</h2>
          <p className="mt-1 text-sm text-muted">Take two short calls with an AI customer: an upset customer and an everyday query, like the ops round at a BPO. Speak your answers out loud. You get a score for opening, empathy, solving the problem, clear speaking and closing, with tips.</p>
        </div>
        {!callOn ? (
          <p className="text-sm text-muted">Call practice is paused for maintenance. Please try again later.</p>
        ) : callOpen ? (
          <Link href={`/test/${callOpen.token}`} className="btn-primary">Continue your practice call</Link>
        ) : (
          <StartCall />
        )}
        <p className="text-xs text-muted">About 10 minutes. Use Chrome, Edge or Safari with your volume up, in a quiet place. Free, up to {CALL_PRACTICE_PER_DAY} a day. Only the words we hear are kept, never a recording.</p>
        {callDone.length > 0 && (
          <ul className="divide-y divide-line border-t border-line text-sm">
            {callDone.slice(0, 5).map((r) => {
              const c = r.result as CallRes;
              return (
                <li key={r.token} className="flex items-center justify-between gap-3 py-2">
                  <span>{new Date(r.completed_at || r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {c.lang === "hinglish" ? "Hinglish" : "English"}</span>
                  <span className="font-semibold">{r.score ?? "-"} / 100 <span className="font-normal text-muted">{c.verdict}</span></span>
                  <Link href={`/test/${r.token}`} className="text-brand">View</Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {done.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-serif text-xl font-bold">Your results</h2>
          <ul className="divide-y divide-line text-sm">
            {done.map((r) => (
              <li key={r.token} className="flex items-center justify-between gap-3 py-2">
                <span>{new Date(r.completed_at || r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                <span className="font-semibold">{r.score ?? "-"} / 100 <span className="font-normal text-muted">{(r.result as { band?: string } | null)?.band || ""}</span></span>
                <Link href={`/test/${r.token}`} className="text-brand">View</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
