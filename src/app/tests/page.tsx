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

export const metadata: Metadata = { title: "English test · Interviewly" };
export const dynamic = "force-dynamic";

export default async function TestsPage() {
  const { user } = await getUser();
  if (!user) redirect("/login?next=/tests");
  if (await isAdminUser(user.id)) redirect("/admin");

  const admin = createAdminClient();
  const [on, prices, { data: profile }, { data: mine }] = await Promise.all([
    isOn("english_test"),
    getPrices(),
    admin.from("profiles").select("english_credits").eq("id", user.id).single(),
    admin.from("assessments").select("token, status, score, result, via_credit, created_at, completed_at").eq("user_id", user.id).eq("kind", "english").eq("source", "self").order("created_at", { ascending: false }).limit(20),
  ]);
  const rows = mine || [];
  const open = rows.find((r) => r.status !== "completed");
  const freeUsed = rows.some((r) => !r.via_credit);
  const credits = profile?.english_credits || 0;
  const done = rows.filter((r) => r.status === "completed");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Spoken English test</h1>
        <p className="mt-1 text-muted">An 8-minute check of how clearly and correctly you speak English: read aloud, listen and repeat, and answer two short questions. You get a score out of 100 with feedback.</p>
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

      {done.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-semibold">Your results</h2>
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
