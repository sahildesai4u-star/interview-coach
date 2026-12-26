import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyOrg, inactiveOrgMessage } from "@/lib/employers";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { trialEndsAt } from "@/lib/orgs";
import { Meter, PageHeader, StatTile, SectionTitle } from "@/components/ui";

export const metadata = { title: "Hiring workspace · Proveo" };

export default async function EmployersHome() {
  const { supabase, user, org } = await getMyOrg();
  if (!user) redirect("/login?next=/employers");

  if (!org) redirect("/employers/start");

  const [{ data: roles }, { data: screens }, { data: reports }] = await Promise.all([
    supabase.from("org_roles").select("id, title, questions_locked, interview_mode, created_at, ends_at, closed_at, cvs_deleted_at").eq("org_id", org.id).order("created_at", { ascending: false }),
    supabase.from("cv_screens").select("org_role_id, status, decision"),
    supabase.from("org_interview_reports").select("org_role_id, overall_score"),
  ]);
  type Funnel = { screened: number; invited: number; interviewed: number; shortlisted: number; best: number | null };
  const funnel = new Map<string, Funnel>();
  for (const r of roles || []) funnel.set(r.id, { screened: 0, invited: 0, interviewed: 0, shortlisted: 0, best: null });
  for (const s of screens || []) {
    const f = funnel.get(s.org_role_id);
    if (!f) continue;
    f.screened += 1;
    if (s.status !== "screened") f.invited += 1;
    if (s.status === "completed") f.interviewed += 1;
    if (s.decision === "shortlisted" || s.decision === "hired") f.shortlisted += 1;
  }
  for (const r of reports || []) {
    const f = funnel.get(r.org_role_id);
    if (f && r.overall_score !== null) f.best = Math.max(f.best ?? 0, r.overall_score);
  }
  const plan = ORG_PLANS[org.plan as OrgPlan] || ORG_PLANS.trial;
  const trial = org.plan === "trial";

  const totals = [...funnel.values()].reduce((t, f) => ({ screened: t.screened + f.screened, invited: t.invited + f.invited, interviewed: t.interviewed + f.interviewed, shortlisted: t.shortlisted + f.shortlisted }), { screened: 0, invited: 0, interviewed: 0, shortlisted: 0 });
  const trialEnds = trialEndsAt(org).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={`${plan.label} plan${trial ? ` · trial ends ${trialEnds}` : ""}`}
        title={org.name}
        sub="Your hiring at a glance"
        actions={
          <>
            <Link href="/employers/billing" className="btn-ghost">Plan &amp; usage</Link>
            {org.status === "active" && <Link href="/employers/roles/new" className="btn-primary">+ New job opening</Link>}
          </>
        }
      />

      {org.status !== "active" && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{inactiveOrgMessage(org)}</div>}

      <section className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatTile label="Open roles" value={String((roles || []).length)} tone="indigo" />
          <StatTile label="CVs screened" value={String(totals.screened)} tone="sky" />
          <StatTile label="Interviewed" value={String(totals.interviewed)} tone="violet" />
          <StatTile label="Shortlisted" value={String(totals.shortlisted)} tone="emerald" />
        </div>
        <div className="card space-y-4">
          <p className="text-xs font-bold text-muted">This period&apos;s usage</p>
          <Meter label="CV screens" used={org.used_screens} included={org.included_screens} note={!trial && org.used_screens > org.included_screens ? `${org.used_screens - org.included_screens} over plan (billed as overage)` : undefined} />
          <Meter label="AI interviews" used={org.used_interviews} included={org.included_interviews} note={!trial && org.used_interviews > org.included_interviews ? `${org.used_interviews - org.included_interviews} over plan (billed as overage)` : undefined} />
        </div>
      </section>

      {org.status === "active" && (roles || []).length === 0 && (
        <div className="grid items-center gap-6 overflow-hidden rounded-[14px] bg-ink p-8 text-white sm:grid-cols-[1fr_240px]">
          <div>
            <p className="hand -rotate-1 text-xl text-accent">start here</p>
            <h2 className="mt-1 text-2xl font-bold">Create your first job opening</h2>
            <p className="mt-2 text-sm text-white/75">Paste a job description. We draft an 18-question interview bank, then you upload CVs and invite your shortlist.</p>
            <Link href="/employers/roles/new" className="mt-5 inline-flex rounded-[10px] bg-accent px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white">New job opening</Link>
          </div>
          <ol className="space-y-2 text-sm text-white/80">{["Paste the job description", "Upload CVs and get a ranked list", "Invite the best to an AI interview"].map((x, n) => <li key={x} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white/10 text-xs font-bold text-accent">{n + 1}</span>{x}</li>)}</ol>
        </div>
      )}

      {(roles || []).length > 0 && (
        <section className="space-y-4">
          <SectionTitle title="Job openings" sub="Click a role to screen CVs, send tests and review interviews." />
          <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
            <div className="hidden grid-cols-[1.6fr_repeat(4,1fr)_90px] gap-4 border-b border-line bg-deep/60 px-6 py-3 text-xs font-bold text-muted md:grid">
              <span>Role</span><span>Screened</span><span>Invited</span><span>Interviewed</span><span>Shortlisted</span><span className="text-right">Top</span>
            </div>
            <ul className="divide-y divide-line">
              {(roles || []).map((r) => {
                const f = funnel.get(r.id)!;
                const cells: [string, number][] = [["Screened", f.screened], ["Invited", f.invited], ["Interviewed", f.interviewed], ["Shortlisted", f.shortlisted]];
                return (
                  <li key={r.id}>
                    <Link href={`/employers/roles/${r.id}`} className="group grid grid-cols-4 gap-x-2 gap-y-4 px-5 py-5 transition hover:bg-raised/50 md:px-6 md:grid-cols-[1.6fr_repeat(4,1fr)_90px] md:items-center md:gap-4">
                      <span className="col-span-4 md:col-span-1">
                        <span className="block text-lg font-bold group-hover:underline group-hover:decoration-accent group-hover:decoration-[3px] group-hover:underline-offset-4">{r.title}</span>
                        <span className="mt-1 flex flex-wrap gap-1.5">
                          <span className="chip">{r.interview_mode === "video" ? "Video" : "Audio"} interview</span>
                          <span className={`chip ${r.questions_locked ? "!bg-emerald-50 !text-emerald-800" : "!bg-amber-50 !text-amber-900"}`}>{r.questions_locked ? "Ready" : "Questions not locked"}</span>
                          <span className="chip">{r.cvs_deleted_at || r.closed_at || new Date(r.ends_at).getTime() <= Date.now() ? "Ended" : `Ends ${new Date(r.ends_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}</span>
                        </span>
                      </span>
                      {cells.map(([l, v]) => (
                        <span key={l} className="flex flex-col-reverse md:block">
                          <span className="text-xs text-muted md:hidden">{l}</span>
                          <span className="font-serif text-xl font-bold">{v}</span>
                          <span className="mt-1 hidden h-1.5 overflow-hidden rounded-full bg-raised md:block"><span className="block h-full rounded-full bg-brand" style={{ width: `${f.screened ? Math.max(v ? 6 : 0, Math.round((v / f.screened) * 100)) : 0}%` }} /></span>
                        </span>
                      ))}
                      <span className={`col-span-4 md:col-span-1 md:block md:text-right ${f.best === null ? "hidden" : ""}`}>{f.best !== null ? <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800"><span className="font-semibold md:hidden">Top score </span>{f.best}</span> : <span className="text-sm text-muted">–</span>}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
