import { ScoreRing } from "@/components/ui";
import { isAdminUser } from "@/lib/admin";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { getPrices } from "@/lib/pricing";
import type { AtsReport } from "@/lib/claude";
import { AtsCheckForm, BuildCvForm } from "./forms";
import { ATS_FREE_PER_MONTH, ATS_FREE_WINDOW_DAYS } from "@/lib/config";

export const metadata = { title: "CV Studio · Proveo" };

function colour(s: number) {
  return s >= 75 ? "text-emerald-600" : s >= 55 ? "text-accent" : "text-red-600";
}

export default async function CvStudio() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/cv");
  if (await isAdminUser(user.id)) redirect("/admin");

  const [{ data: profile }, { data: checks }, { data: builds }, prices] = await Promise.all([
    supabase.from("profiles").select("cv_text, target_role, onboarded, ats_credits").eq("id", user.id).single(),
    supabase.from("ats_checks").select("id, score, report, target_role, created_at, source, via_credit").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("cv_builds").select("id, score_before, score_after, paid, created_at, target_role").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
    getPrices(),
  ]);
  if (!profile?.onboarded || !profile.cv_text) redirect("/onboarding");

  const latest = checks?.[0];
  const report = latest?.report as AtsReport | undefined;
  // One free check per rolling 30 days (rewrites and paid checks don't use it).
  const weekAgo = Date.now() - ATS_FREE_WINDOW_DAYS * 86400000;
  const freeUsed = (checks || []).filter((c) => c.source === "check" && !c.via_credit && new Date(c.created_at).getTime() >= weekAgo);
  const freeLeft = freeUsed.length < ATS_FREE_PER_MONTH;
  const nextFree = freeLeft ? null : new Date(Math.min(...freeUsed.map((c) => new Date(c.created_at).getTime())) + ATS_FREE_WINDOW_DAYS * 86400000);
  const credits = profile.ats_credits || 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm font-semibold text-muted">CV Studio</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-[2.1rem]">Get your CV past the filters</h1>
        <p className="mt-1 text-sm text-muted">
          Check how your CV scores with ATS (the software recruiters use to filter CVs) for <b className="text-ink">{profile.target_role}</b>, then get an ATS-friendly version.{" "}
          <Link href="/onboarding" className="text-brand">Change role or CV</Link>
        </p>
      </div>

      <div className="card space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-bold">Your ATS score</h2>
            <p className="text-xs text-muted">{freeLeft ? "Your free check for this month is ready" : `Free check used. Next free check on ${nextFree?.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}{credits > 0 ? ` · ${credits} paid check${credits === 1 ? "" : "s"} left` : ""}</p>
          </div>
          {report && <ScoreRing value={report.score} size={96} label="ATS" />}
        </div>

        {report ? (
          <>
            <p className="text-sm">{report.verdict}</p>
            <div className="space-y-2">
              {report.breakdown.map((b) => (
                <div key={b.area}>
                  <div className="flex justify-between text-sm"><span>{b.area}</span><span className={`font-semibold ${colour(b.score)}`}>{b.score}</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand" style={{ width: `${b.score}%` }} /></div>
                  <p className="mt-0.5 text-xs text-muted">{b.note}</p>
                </div>
              ))}
            </div>
            {report.missing_keywords.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase text-muted">Keywords recruiters search for that your CV is missing</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {report.missing_keywords.map((k) => <span key={k} className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs text-red-700">{k}</span>)}
                </div>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold uppercase text-muted">Top fixes</p>
              <ul className="mt-1 space-y-1.5 text-sm">
                {report.fixes.map((f) => <li key={f.issue}><b>{f.issue}:</b> {f.fix}</li>)}
              </ul>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">Get your score in about 10 seconds.</p>
        )}
        <AtsCheckForm hasResult={Boolean(report)} canCheck={freeLeft || credits > 0} price={prices.atsCheck.price} fullPrice={prices.atsCheck.full} />
      </div>

      <div id="rewrite" className="card space-y-4 border-brand/30">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold">Build my ATS-friendly CV</h2>
            <p className="text-sm text-muted">
              Claude rewrites your CV for your target role: stronger bullets, the right keywords, clean ATS-safe format. Download as Word or PDF.
              It never invents experience. It suggests where to add numbers instead.
            </p>
          </div>
          <p className="shrink-0 text-2xl font-extrabold">
            ₹{prices.cvBuild.price}
            {prices.cvBuild.price < prices.cvBuild.full && <span className="ml-1 text-sm font-medium text-muted line-through">₹{prices.cvBuild.full}</span>}
          </p>
        </div>
        <p className="text-xs text-muted">See your new score and a preview first; pay only to download.</p>
        <BuildCvForm />
      </div>

      {builds && builds.length > 0 && (
        <div className="card divide-y divide-line !p-0">
          <p className="px-5 py-3 text-sm font-semibold">Your CVs</p>
          {builds.map((b) => (
            <Link key={b.id} href={`/cv/${b.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-raised">
              <div>
                <p className="text-sm font-medium">{b.target_role}</p>
                <p className="text-xs text-muted">{new Date(b.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
              <span className="text-sm">
                {b.score_before} → <b className={colour(b.score_after ?? 0)}>{b.score_after}</b> {b.paid ? "· ✓" : "· locked"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
