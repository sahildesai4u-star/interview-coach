import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { OrgSettings, Members } from "./org-actions";

// Read-only view of an employer workspace for support, plus plan and member management.
export default async function OrgDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const { admin } = ctx;
  const { data: org } = await admin.from("organizations").select("*").eq("id", id).maybeSingle();
  if (!org) notFound();

  const [{ data: members }, { data: pending }, { data: roles }, { data: req }] = await Promise.all([
    admin.from("org_members").select("user_id, role").eq("org_id", id),
    admin.from("org_pending_members").select("id, email, role").eq("org_id", id),
    admin.from("org_roles").select("id, title, questions_locked, interview_mode, created_at").eq("org_id", id).order("created_at", { ascending: false }),
    admin.from("employer_requests").select("contact_name, email, created_at").eq("org_id", id).maybeSingle(),
  ]);
  const ids = (members || []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await admin.from("profiles").select("id, email, full_name").in("id", ids) : { data: [] };
  const roleIds = (roles || []).map((r) => r.id);
  const [{ data: screens }, { data: reports }] = roleIds.length
    ? await Promise.all([
        admin.from("cv_screens").select("org_role_id, status, decision").in("org_role_id", roleIds),
        admin.from("org_interview_reports").select("org_role_id").in("org_role_id", roleIds),
      ])
    : [{ data: [] }, { data: [] }];
  const plan = ORG_PLANS[org.plan as OrgPlan];

  return (
    <div className="space-y-6">
      <Link href="/admin/employers/orgs" className="text-sm text-muted hover:text-ink">← Organizations</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-semibold">{org.name}</h2>
          <p className="text-sm text-muted">
            {plan?.label} · {org.status} · since {new Date(org.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            {req && <> · requested by {req.contact_name} ({req.email})</>}
          </p>
        </div>
        <p className="text-sm">
          <b>{org.used_screens}</b>/{org.included_screens} screens · <b>{org.used_interviews}</b>/{org.included_interviews} interviews · period from {new Date(org.period_start).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h3 className="mb-4 font-semibold">Plan, allowance and status</h3>
          <OrgSettings org={org} isSuper={ctx.level === "super"} />
        </section>
        <section className="card">
          <h3 className="mb-4 font-semibold">Members</h3>
          <Members
            orgId={id}
            members={(members || []).map((m) => {
              const p = (profiles || []).find((x) => x.id === m.user_id);
              return { user_id: m.user_id, role: m.role, email: p?.email || null, name: p?.full_name || null };
            })}
            pending={pending || []}
          />
        </section>
      </div>

      <section className="card">
        <h3 className="mb-3 font-semibold">Job openings (read-only)</h3>
        {!roles?.length ? <p className="text-sm text-muted">No job openings yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase text-muted">
                <th className="py-2 font-semibold">Role</th>
                <th className="py-2 font-semibold">CVs</th>
                <th className="py-2 font-semibold">Invited</th>
                <th className="py-2 font-semibold">Interviewed</th>
                <th className="py-2 font-semibold">Shortlisted</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => {
                const s = (screens || []).filter((x) => x.org_role_id === r.id);
                return (
                  <tr key={r.id} className="border-b border-line last:border-0">
                    <td className="py-2.5">{r.title} <span className="text-xs text-muted">· {r.interview_mode} · {r.questions_locked ? "locked" : "draft"}</span></td>
                    <td className="py-2.5">{s.length}</td>
                    <td className="py-2.5">{s.filter((x) => x.status !== "screened").length}</td>
                    <td className="py-2.5">{(reports || []).filter((x) => x.org_role_id === r.id).length}</td>
                    <td className="py-2.5">{s.filter((x) => x.decision === "shortlisted" || x.decision === "hired").length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <p className="mt-3 text-xs text-muted">Candidate CVs and interview answers stay with the employer and aren&apos;t shown in the admin view.</p>
      </section>
    </div>
  );
}
