import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyOrg, inactiveOrgMessage } from "@/lib/employers";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { BoardArt } from "@/components/art";

function Meter({ label, used, included, trial }: { label: string; used: number; included: number; trial: boolean }) {
  const pct = included ? Math.min(100, Math.round((used / included) * 100)) : 0;
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="font-semibold">{used} <span className="font-normal text-muted">/ {included}</span></span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
        <div className={`h-full rounded-full ${pct >= 90 ? "bg-red-600" : "bg-brand"}`} style={{ width: `${pct}%` }} />
      </div>
      {!trial && used > included && <p className="mt-1 text-xs text-amber-700">{used - included} over your plan (billed as overage)</p>}
    </div>
  );
}

export default async function EmployersHome() {
  const { supabase, user, org } = await getMyOrg();
  if (!user) redirect("/login?next=/employers");

  if (!org) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="card space-y-3 text-center">
          <h1 className="font-serif text-2xl font-semibold">Employer workspace</h1>
          <p className="text-sm text-muted">Your account isn&apos;t linked to an employer workspace yet. Request access and we&apos;ll set one up, usually within one working day.</p>
          <Link href="/?for=employers#request" className="btn-primary mx-auto w-fit">Request access</Link>
        </div>
      </div>
    );
  }

  const [{ data: roles }, { data: screens }, { data: reports }] = await Promise.all([
    supabase.from("org_roles").select("id, title, questions_locked, interview_mode, created_at").eq("org_id", org.id).order("created_at", { ascending: false }),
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

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[28px] border border-line bg-deep p-7">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-brand">{plan.label} plan{trial ? ` · ends ${new Date(new Date(org.period_start).getTime() + 30 * 86400000).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold">{org.name}</h1>
          </div>
          <div className="flex gap-2">
            <Link href="/employers/billing" className="btn-ghost">Plan &amp; usage</Link>
            {org.status === "active" && <Link href="/employers/roles/new" className="btn-primary">New job opening</Link>}
          </div>
        </div>
        <div className="relative mt-6 grid gap-3 sm:grid-cols-2">
          <Meter label="CV screens" used={org.used_screens} included={org.included_screens} trial={trial} />
          <Meter label="AI interviews" used={org.used_interviews} included={org.included_interviews} trial={trial} />
        </div>
      </section>

      {org.status !== "active" && <div className="card text-sm">{inactiveOrgMessage(org)}</div>}

      {org.status === "active" && (roles || []).length === 0 && (
        <div className="grid items-center gap-6 rounded-[28px] border border-line bg-surface p-8 sm:grid-cols-[1fr_220px]">
          <div>
            <h2 className="font-serif text-2xl font-semibold">Create your first job opening</h2>
            <p className="mt-2 text-sm text-muted">Paste a job description. We&apos;ll draft an 18-question interview bank, then you upload CVs and invite your shortlist.</p>
            <Link href="/employers/roles/new" className="btn-primary mt-4">New job opening</Link>
          </div>
          <div className="aspect-[3/2]"><BoardArt /></div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {(roles || []).map((r) => {
          const f = funnel.get(r.id)!;
          const steps: [string, number][] = [["Screened", f.screened], ["Invited", f.invited], ["Interviewed", f.interviewed], ["Shortlisted", f.shortlisted]];
          return (
            <Link key={r.id} href={`/employers/roles/${r.id}`} className="group rounded-3xl border border-line bg-surface p-5 transition hover:border-brand/50">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-serif text-xl font-semibold group-hover:text-brand">{r.title}</p>
                  <p className="text-xs text-muted">{r.interview_mode === "video" ? "Video" : "Audio"} interviews · {r.questions_locked ? "bank locked" : "bank not locked"}</p>
                </div>
                {f.best !== null && <span className="chip !bg-brand-dark/25 !text-brand">Top score {f.best}</span>}
              </div>
              <div className="mt-5 space-y-2">
                {steps.map(([l, v]) => (
                  <div key={l} className="grid grid-cols-[90px_1fr_32px] items-center gap-2 text-xs">
                    <span className="text-muted">{l}</span>
                    <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand" style={{ width: `${f.screened ? Math.max(v ? 4 : 0, Math.round((v / f.screened) * 100)) : 0}%` }} /></div>
                    <span className="text-right font-semibold">{v}</span>
                  </div>
                ))}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
