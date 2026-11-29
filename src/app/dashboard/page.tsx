import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { MODES, PACKS, type InterviewMode } from "@/lib/config";
import PayButton from "@/components/pay-button";
import { getPrices, formatEnds } from "@/lib/pricing";
import { Price, PromoBanner } from "@/components/price";
import type { PackId } from "@/lib/config";
import type { CvSummary } from "@/lib/claude";
import StartButton from "./start-button";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Dashboard() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: interviews }, prices] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("interviews")
      .select("id, mode, status, overall_score, paid, price_inr, target_role, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    getPrices(),
  ]);
  if (profile?.is_admin) redirect("/admin"); // admins manage the platform; they don't take interviews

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

  if (!profile?.onboarded) {
    if (openInvites.length) redirect(`/invite/${openInvites[0].token}`);
    if (openTests?.length) redirect(`/test/${openTests[0].token}`);
    const { count: orgs } = await supabase.from("org_members").select("id", { count: "exact", head: true });
    if ((orgs || 0) > 0) redirect("/employers");
    redirect("/onboarding");
  }

  const cv = profile.cv_summary as CvSummary | null;

  return (
    <div className="space-y-8">
      {prices.promo.active && <PromoBanner pct={prices.promo.pct} ends={formatEnds(prices.promo.endsAt)} />}
      {(openTests || []).map((t) => (
        <a key={t.token} href={`/test/${t.token}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/40 bg-brand-dark/15 p-4 transition hover:bg-brand-dark/25">
          <div>
            <p className="font-semibold">{orgName(t.org_id)} sent you a {t.kind === "english" ? "spoken English" : "aptitude"} test</p>
            <p className="text-sm text-muted">Free for you. Valid until {new Date(t.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}.</p>
          </div>
          <span className="btn-primary">Start the test</span>
        </a>
      ))}
      {openInvites.map((i) => (
        <a key={i.token} href={`/invite/${i.token}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/40 bg-brand-dark/15 p-4 transition hover:bg-brand-dark/25">
          <div>
            <p className="text-sm text-brand">Interview invitation</p>
            <p className="font-semibold">{i.org_roles?.organizations?.name} · {i.org_roles?.title}</p>
            <p className="text-xs text-muted">Valid until {new Date(i.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</p>
          </div>
          <span className="btn-primary">{i.interview_id ? "Continue" : "Open invitation"}</span>
        </a>
      ))}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Hi{profile.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""} 👋</h1>
          <p className="text-sm text-muted">
            Practising for <b className="text-ink">{profile.target_role}</b>
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/auth/update-password" className="btn-ghost !py-1.5">Change password</Link>
          <Link href="/onboarding" className="btn-ghost !py-1.5">Edit profile / CV</Link>
        </div>
      </div>

      {cv && (
        <div className="card">
          <h2 className="font-semibold">How the interviewer sees your CV</h2>
          <p className="mt-1 text-sm text-muted">{cv.headline}</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase text-muted">Likely to be asked about</p>
              <ul className="mt-1 list-disc pl-5 text-sm">{cv.highlights.slice(0, 4).map((h) => <li key={h}>{h}</li>)}</ul>
            </div>
            {cv.gaps_or_risks.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase text-muted">Be ready to explain</p>
                <ul className="mt-1 list-disc pl-5 text-sm">{cv.gaps_or_risks.slice(0, 4).map((h) => <li key={h}>{h}</li>)}</ul>
              </div>
            )}
          </div>
        </div>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold">Start an interview</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {(Object.keys(MODES) as InterviewMode[]).map((mode) => {
            const m = MODES[mode];
            return (
              <div key={mode} className="card flex flex-col">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-semibold">{m.label}</h3>
                  <Price className="text-sm font-bold" price={prices.modes[mode].price} full={m.priceInr} />
                </div>
                <p className="mt-2 text-sm text-muted">{m.blurb}</p>
                <ul className="mt-3 flex-1 space-y-1 text-xs">
                  {m.features.map((f) => <li key={f}>✓ {f}</li>)}
                </ul>
                {mode !== "text" && (profile[`credits_${mode}`] ?? 0) > 0 && (
                  <p className="mt-3 text-xs font-semibold text-emerald-600">{profile[`credits_${mode}`]} prepaid left — report unlocks automatically</p>
                )}
                {mode !== "text" && !(profile[`credits_${mode}`] > 0) && (
                  <p className="mt-3 text-xs text-muted">Pay only after the interview, to see your full report.</p>
                )}
                <div className="mt-4">
                  {m.available ? <StartButton mode={mode} /> : <span className="text-xs font-semibold text-accent">Coming soon</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card flex flex-col gap-4 border-brand/30 bg-brand/5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">Is your CV getting past the filters?</h2>
          <p className="text-sm text-muted">Free ATS score for {profile.target_role} — then an ATS-friendly rewrite for ₹{prices.cvBuild.price}.</p>
        </div>
        <Link href="/cv" className="btn-primary">Check my CV free</Link>
      </section>

      <section className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">Save with interview packs</h2>
          <p className="text-sm text-muted">Practise more for less. Credits never expire.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PACKS) as PackId[]).map((pid) => (
            <PayButton key={pid} body={{ pack: pid }} label={`${PACKS[pid].label} · ₹${prices.packs[pid].price}`} className="btn-ghost" />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Your interviews</h2>
        {!interviews?.length ? (
          <p className="text-sm text-muted">No interviews yet — start your first one above.</p>
        ) : (
          <div className="card divide-y divide-line !p-0">
            {interviews.map((i) => (
              <Link
                key={i.id}
                href={i.status === "completed" ? `/results/${i.id}` : `/interview/${i.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-raised"
              >
                <div>
                  <p className="text-sm font-medium">{MODES[i.mode as InterviewMode].label} · {i.target_role}</p>
                  <p className="text-xs text-muted">{new Date(i.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                <span className="text-sm font-semibold">
                  {i.status === "completed" ? `${i.overall_score ?? "–"}/100` : "Resume →"}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
