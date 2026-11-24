import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyOrg, inactiveOrgMessage } from "@/lib/employers";

// Minimal landing for recruiters: their roles and a way to open or create one.
// (The full dashboard with invited / started / completed counts comes with the recruiter dashboard.)
export default async function EmployersHome() {
  const { supabase, user, org } = await getMyOrg();
  if (!user) redirect("/login?next=/employers");

  if (!org) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="card space-y-3">
          <h1 className="text-xl font-bold">For Employers</h1>
          <p className="text-sm text-muted">
            Your account isn&apos;t linked to an employer organization yet. Employer access is set up by our team after a short approval.
          </p>
          <Link href="/support" className="btn-primary w-fit">Contact us</Link>
        </div>
      </div>
    );
  }

  const [{ data: roles }, { data: screens }] = await Promise.all([
    supabase.from("org_roles").select("id, title, questions_locked, created_at").eq("org_id", org.id).order("created_at", { ascending: false }),
    supabase.from("cv_screens").select("org_role_id"),
  ]);
  const counts = new Map<string, number>();
  (screens || []).forEach((s) => counts.set(s.org_role_id, (counts.get(s.org_role_id) || 0) + 1));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{org.name}</h1>
          <p className="text-sm text-muted">
            {org.used_screens} of {org.included_screens} CV screens used{org.plan === "trial" ? " (trial)" : ""}
          </p>
        </div>
        {org.status === "active" && <Link href="/employers/roles/new" className="btn-primary">New job opening</Link>}
      </div>

      {org.status !== "active" && <div className="card text-sm">{inactiveOrgMessage(org)}</div>}

      {org.status === "active" && (roles || []).length === 0 && (
        <div className="card text-sm text-muted">No job openings yet. Create one, paste the job description and upload CVs to rank them.</div>
      )}

      <div className="space-y-3">
        {(roles || []).map((r) => (
          <Link key={r.id} href={`/employers/roles/${r.id}`} className="card flex items-center justify-between gap-3 transition hover:border-brand/50">
            <div>
              <p className="font-semibold">{r.title}</p>
              <p className="text-xs text-muted">
                {counts.get(r.id) || 0} CV{(counts.get(r.id) || 0) === 1 ? "" : "s"} screened · {r.questions_locked ? "questions locked" : "questions not locked"}
              </p>
            </div>
            <span className="text-sm font-semibold text-brand">Open →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
