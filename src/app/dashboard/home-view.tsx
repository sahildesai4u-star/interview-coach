import Link from "next/link";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MODES, PACKS, type InterviewMode } from "@/lib/config";
import PayButton from "@/components/pay-button";
import { getPrices, formatEnds } from "@/lib/pricing";
import { Price, PromoBanner } from "@/components/price";
import type { PackId } from "@/lib/config";
import type { CvSummary } from "@/lib/claude";
import StartButton from "./start-button";
import { createAdminClient } from "@/lib/supabase/admin";
import { englishBand } from "@/lib/assessments/english-content";
import { WEEK_PASS } from "@/lib/config";
import { hasBoughtKit } from "@/lib/kit";
import { ScoreRing, Sparkline, StatTile, PageHeader, SectionTitle, Icon, Tick, type IconName } from "@/components/ui";

/**
 * A candidate's home page. `db` is the database as that person sees it. The admin's "See what they see" passes
 * `seen` instead: the same page with nobody sent anywhere, shown where nothing on it can be pressed.
 */
export default async function HomeView({ db: supabase, user, seen = false }: { db: SupabaseClient; user: { id: string; email?: string | null }; seen?: boolean }) {
  const [{ data: profile }, { data: interviews }, prices] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("interviews")
      .select("id, mode, status, overall_score, paid, price_inr, target_role, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
    getPrices(),
  ]);
  if (profile?.is_admin && !seen) redirect("/admin"); // admins manage the platform; they don't take interviews

  // Interview invitations from employers, matched by the signed-in email.
  const svc = createAdminClient();
  const { data: invites } = user.email
    ? await svc
        .from("candidate_invites")
        .select("token, expires_at, interview_id, org_roles(title, organizations(name))")
        .eq("email", user.email.toLowerCase())
        .gt("expires_at", new Date().toISOString())
        .limit(10)
    : { data: [] };
  const doneIds = new Set(
    ((await svc.from("interviews").select("id").in("id", (invites || []).map((i) => i.interview_id).filter(Boolean) as string[]).eq("status", "completed")).data || []).map((i) => i.id),
  );
  const openInvites = (invites || []).filter((i) => !i.interview_id || !doneIds.has(i.interview_id)) as unknown as {
    token: string; expires_at: string; interview_id: string | null; org_roles: { title: string; organizations: { name: string } } | null;
  }[];

  // Tests an employer sent to this email (open and not expired).
  const { data: openTests } = user.email
    ? await svc.from("assessments").select("token, kind, org_id, expires_at").eq("source", "employer").eq("email", user.email.toLowerCase()).neq("status", "completed").gt("expires_at", new Date().toISOString()).limit(5)
    : { data: [] };
  const testOrgIds = [...new Set((openTests || []).map((t) => t.org_id).filter(Boolean) as string[])];
  const { data: testOrgs } = testOrgIds.length ? await svc.from("organizations").select("id, name").in("id", testOrgIds) : { data: [] };
  const orgName = (id: string | null) => (testOrgs || []).find((o) => o.id === id)?.name || "An employer";

  if (!profile?.onboarded && seen) return <p className="card">They haven&apos;t finished signing up. They see the first set-up page: their role, their experience and their CV.</p>;
  if (!profile?.onboarded) {
    if (openInvites.length) redirect(`/invite/${openInvites[0].token}`);
    if (openTests?.length) redirect(`/test/${openTests[0].token}`);
    const { count: orgs } = await supabase.from("org_members").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((orgs || 0) > 0) redirect("/employers");
    redirect("/onboarding");
  }

  const cv = profile.cv_summary as CvSummary | null;
  const { data: myEnglish } = await svc.from("assessments").select("score").eq("user_id", user.id).eq("source", "self").eq("kind", "english").eq("status", "completed").order("completed_at", { ascending: false }).limit(1);
  const english = myEnglish?.[0]?.score ?? null;
  const ownsKit = await hasBoughtKit(user.id);

  const done = (interviews || []).filter((i) => i.status === "completed" && i.overall_score !== null);
  const trend = [...done].reverse().map((i) => i.overall_score as number);
  const recent = trend.slice(-3);
  const readiness = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : null;
  const best = trend.length ? Math.max(...trend) : null;
  const delta = trend.length >= 2 ? trend[trend.length - 1] - trend[0] : null;
  const passActive = profile.pass_until && new Date(profile.pass_until).getTime() > Date.now() && (profile.pass_reports ?? 0) > 0;
  const credits = (profile.credits_audio ?? 0) + (profile.credits_video ?? 0) + (passActive ? profile.pass_reports : 0);
  const daysToGo = profile.interview_date ? Math.ceil((new Date(`${profile.interview_date}T09:00:00+05:30`).getTime() - Date.now()) / 86400000) : null;
  const first = profile.full_name ? profile.full_name.split(" ")[0] : "";
  const verdict = readiness === null ? "Take your first interview to get a readiness score." : readiness >= 80 ? "You're interview-ready. Keep sharp with a video round." : readiness >= 60 ? "Close. A couple more rounds should get you there." : "Good start. Work through your report's fixes, then try again.";
  const modeIcon: Record<InterviewMode, IconName> = { text: "chat", audio: "mic", video: "video" };

  return (
    <div className="space-y-8">
      {prices.promo.active && <PromoBanner pct={prices.promo.pct} ends={formatEnds(prices.promo.endsAt)} />}

      <PageHeader
        eyebrow={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        title={`Welcome back${first ? `, ${first}` : ""}`}
        sub={<>Preparing for <b className="text-ink">{profile.target_role}</b> · <Link href="/onboarding" className="font-medium text-brand hover:underline">change</Link></>}
        actions={<a href="#practice" className="btn-primary">Start practice</a>}
      />

      {daysToGo !== null && daysToGo >= 0 && (
        <section className="flex flex-wrap items-center gap-5 rounded-[14px] border border-ink/15 bg-surface p-5">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-[10px] bg-accent text-ink">
            <div className="text-center leading-none"><p className="text-[1.7rem] font-bold" style={{ fontStretch: "118%" }}>{daysToGo}</p><p className="text-xs font-semibold">{daysToGo === 1 ? "day" : "days"}</p></div>
          </div>
          <div className="min-w-[200px] flex-1">
            <p className="font-serif text-lg font-bold">{daysToGo === 0 ? "Your interview is today. You've got this." : `Your interview is in ${daysToGo} ${daysToGo === 1 ? "day" : "days"}`}</p>
            <p className="text-sm text-muted">{passActive ? `Your Interview Week Pass is active: ${profile.pass_reports} reports left until ${new Date(profile.pass_until).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.` : `One interview a day until then is a good rhythm. The Interview Week Pass covers ${WEEK_PASS.reports} reports for ₹${prices.weekPass}.`}</p>
          </div>
          {!passActive && <PayButton body={{ weekPass: true }} label={`Get the Week Pass · ₹${prices.weekPass}`} className="btn-primary" />}
        </section>
      )}
      {(daysToGo === null || daysToGo < 0) && (
        <Link href="/onboarding" className="flex items-center justify-between gap-3 rounded-[12px] border border-dashed border-ink/25 px-5 py-3 text-sm transition-colors hover:border-ink">
          <span><b>Got a real interview coming up?</b> <span className="text-muted">Add the date and we&apos;ll count down with you.</span></span>
          <span className="font-semibold underline decoration-accent decoration-[3px] underline-offset-4">Add date</span>
        </Link>
      )}

      {ownsKit && (
        <Link href="/team-leader-kit#buy" className="flex items-center justify-between gap-3 rounded-[12px] border border-ink/15 bg-surface px-5 py-3 text-sm transition-colors hover:border-ink">
          <span><b>Your Team Leader Interview Kit</b> <span className="text-muted">Two PDFs and the Excel test.</span></span>
          <span className="font-semibold underline decoration-accent decoration-[3px] underline-offset-4">Download</span>
        </Link>
      )}

      {((openTests || []).length > 0 || openInvites.length > 0) && (
        <section className="space-y-3">
          <SectionTitle title="Waiting for you" sub="Sent by employers. These are free for you." />
          <div className="grid gap-3 md:grid-cols-2">
            {(openTests || []).map((t) => (
              <a key={t.token} href={`/test/${t.token}`} className="group flex items-center gap-4 rounded-[12px] border border-ink/15 bg-surface p-4 transition-colors hover:border-ink">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-accent text-ink"><Icon name="pencil" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{orgName(t.org_id)}: {t.kind === "english" ? "spoken English" : t.kind === "typing" ? "typing" : "aptitude"} test</span>
                  <span className="block text-xs text-muted">Due {new Date(t.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</span>
                </span>
                <span className="text-sm font-semibold text-brand group-hover:translate-x-0.5">Start</span>
              </a>
            ))}
            {openInvites.map((i) => (
              <a key={i.token} href={`/invite/${i.token}`} className="group flex items-center gap-4 rounded-[12px] border border-ink/15 bg-surface p-4 transition-colors hover:border-ink">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-ink text-white"><Icon name="target" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{i.org_roles?.organizations?.name}: {i.org_roles?.title}</span>
                  <span className="block text-xs text-muted">Interview invitation · due {new Date(i.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</span>
                </span>
                <span className="text-sm font-semibold text-brand group-hover:translate-x-0.5">{i.interview_id ? "Continue" : "Open"}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative overflow-hidden rounded-[14px] bg-ink p-7 text-white">
                    <div className="relative flex flex-wrap items-center gap-7">
            <ScoreRing value={readiness} size={132} dark label="Readiness" />
            <div className="min-w-[200px] flex-1">
              <p className="hand -rotate-1 text-lg text-accent">interview readiness</p>
              <p className="mt-1 text-2xl font-bold leading-snug">{verdict}</p>
              <p className="mt-2 text-sm text-white/70">Average of your last {recent.length || 3} scored interviews.</p>
              {trend.length >= 2 && (
                <div className="mt-4 flex items-end gap-3">
                  <Sparkline values={trend} className="h-10 w-40" stroke="#e8f55c" />
                  <span className={`text-sm font-bold ${delta! >= 0 ? "text-accent" : "text-red-300"}`}>{delta! >= 0 ? "▲" : "▼"} {Math.abs(delta!)} pts</span>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <StatTile label="Interviews done" value={String(done.length)} hint={done.length ? "Keep the streak going" : "None yet"} tone="indigo" />
          <StatTile label="Best score" value={best === null ? "–" : `${best}`} hint="out of 100" tone="emerald" />
          <StatTile label="Prepaid reports" value={String(credits)} hint={passActive ? "Week Pass active" : credits ? "Unlock automatically" : "Save with a pass or pack"} tone="violet" href="/pricing#pass" />
          <StatTile label="Spoken English" value={english === null ? "–" : englishBand(english)} hint={english === null ? "Take the free test" : `${english}/100`} tone="amber" href="/tests" />
        </div>
      </section>

      <section id="practice" className="scroll-mt-24 space-y-4">
        <SectionTitle title="Practise an interview" sub="See your overall score free. Pay only if you want the full report." />
        <div className="grid gap-4 md:grid-cols-3">
          {(Object.keys(MODES) as InterviewMode[]).map((mode) => {
            const m = MODES[mode];
            const featured = mode === "video";
            const left = mode !== "text" ? profile[`credits_${mode}`] ?? 0 : 0;
            return (
              <div key={mode} className={`relative flex flex-col rounded-[14px] border bg-surface p-6 transition-colors ${featured ? "border-ink" : "border-line hover:border-ink/40"}`}>
                {featured && <span className="hand absolute -top-4 right-5 -rotate-2 bg-accent px-2 text-base text-ink">most realistic</span>}
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-raised text-ink"><Icon name={modeIcon[mode]} /></span>
                  <Price className="text-[1.7rem] font-bold" price={prices.modes[mode].price} full={prices.modes[mode].full} />
                </div>
                <h3 className="mt-4 text-lg font-bold">{m.label}</h3>
                <p className="mt-1 text-sm text-muted">{m.blurb}</p>
                <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                  {m.features.map((f) => <li key={f} className="flex gap-2"><Tick />{f}</li>)}
                </ul>
                <p className="mt-4 text-xs text-muted">{left > 0 ? <b className="text-emerald-700">{left} prepaid left, report unlocks automatically</b> : mode === "text" ? "Always free" : "Pay after the interview, only if you want the report"}</p>
                <div className="mt-4">{m.available ? <StartButton mode={mode} /> : <span className="text-xs font-semibold text-accent">Coming soon</span>}</div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card">
          <div className="flex items-center justify-between">
            <SectionTitle title="Your interviews" />
            {done.length > 0 && <span className="chip">{done.length} scored</span>}
          </div>
          {!interviews?.length ? (
            <div className="mt-6 rounded-[12px] border border-dashed border-ink/25 p-8 text-center">
              <p className="hand -rotate-1 text-xl text-brand">your first one is free</p>
              <p className="mt-2 font-semibold">No interviews yet</p>
              <p className="text-sm text-muted">Start with a free chat interview. It takes about 10 minutes.</p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {interviews.map((i) => {
                const sc = i.overall_score as number | null;
                const tone = sc === null ? "bg-raised text-muted" : sc >= 75 ? "bg-emerald-100 text-emerald-800" : sc >= 55 ? "bg-amber-100 text-amber-900" : "bg-red-50 text-red-700";
                return (
                  <li key={i.id}>
                    <Link href={i.status === "completed" ? `/results/${i.id}` : `/interview/${i.id}`} className="-mx-2 flex items-center gap-4 rounded-[10px] px-2 py-3 transition-colors hover:bg-raised/60">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-raised text-ink"><Icon name={modeIcon[i.mode as InterviewMode]} className="h-[18px] w-[18px]" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{i.target_role}</span>
                        <span className="block text-xs text-muted">{MODES[i.mode as InterviewMode].label} · {new Date(i.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                      </span>
                      {i.status === "completed" ? (
                        <span className={`rounded-md px-2.5 py-1 text-sm font-bold ${tone}`}>{sc ?? "–"}</span>
                      ) : (
                        <span className="rounded-md bg-accent px-2.5 py-1 text-xs font-bold text-ink">Resume</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="space-y-4">
          {cv && (
            <div className="card">
              <p className="font-bold">How interviewers see your CV</p>
              <p className="mt-2 text-sm font-medium">{cv.headline}</p>
              <p className="mt-4 text-xs font-semibold text-muted">Likely to be asked about</p>
              <div className="mt-2 flex flex-wrap gap-1.5">{cv.highlights.slice(0, 4).map((h) => <span key={h} className="rounded-lg bg-emerald-50 px-2 py-1 text-xs text-emerald-800">{h}</span>)}</div>
              {cv.gaps_or_risks.length > 0 && (
                <>
                  <p className="mt-4 text-xs font-semibold text-muted">Be ready to explain</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{cv.gaps_or_risks.slice(0, 3).map((h) => <span key={h} className="rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-900">{h}</span>)}</div>
                </>
              )}
            </div>
          )}
          <Link href="/cv" className="group flex items-center gap-4 rounded-[14px] border border-line bg-surface p-5 transition-colors hover:border-ink">
            <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-raised text-ink"><Icon name="doc" /></span>
            <span className="flex-1">
              <span className="block font-semibold">Is your CV passing the ATS?</span>
              <span className="block text-sm text-muted">Free check every month, rewrite for ₹{prices.cvBuild.price}</span>
            </span>
            <span className="text-ink transition-transform group-hover:translate-x-0.5" aria-hidden="true">›</span>
          </Link>
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <p className="font-semibold">Interview Week Pass · ₹{prices.weekPass}</p>
            <p className="text-sm text-muted">{WEEK_PASS.reports} audio or video reports, a CV rewrite and an English retest, for {WEEK_PASS.days} days.</p>
            {!passActive && <PayButton body={{ weekPass: true }} label="Get the pass" className="btn-primary mt-3 w-full" />}
            <p className="mt-4 text-xs font-semibold text-muted">Or packs that never expire</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(PACKS) as PackId[]).map((pid) => (
                <PayButton key={pid} body={{ pack: pid }} label={`${PACKS[pid].label} · ₹${prices.packs[pid].price}`} className="btn-ghost !py-2 text-xs" />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
