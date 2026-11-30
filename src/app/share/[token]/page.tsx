import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { recruiterSafeReport, screenLabel } from "@/lib/employers-shared";
import { ReportView, ScoreRing } from "@/components/report-view";

export const metadata: Metadata = { title: "Shared candidates · Proveo", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Read-only view for a hiring manager. Opened by secret token, expires, can be revoked. No CV files are exposed.
export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = createAdminClient();
  const { data: link } = /^[0-9a-f]{64}$/.test(token)
    ? await admin.from("org_share_links").select("org_role_id, cv_screen_ids, expires_at, revoked").eq("token", token).maybeSingle()
    : { data: null };

  if (!link || link.revoked || new Date(link.expires_at) < new Date()) {
    return (
      <div className="card mx-auto max-w-xl text-center">
        <h1 className="font-serif text-2xl font-extrabold">This link has expired</h1>
        <p className="mt-2 text-muted">Shared candidate links last 7 days. Ask the recruiter for a new one.</p>
      </div>
    );
  }

  const [{ data: role }, { data: screens }, { data: reps }] = await Promise.all([
    admin.from("org_roles").select("title, organizations(name)").eq("id", link.org_role_id).single(),
    admin.from("cv_screens").select("id, candidate_name, storage_path, match_pct, summary, missing_must_haves").in("id", link.cv_screen_ids).eq("org_role_id", link.org_role_id),
    admin.from("org_interview_reports").select("cv_screen_id, report").in("cv_screen_id", link.cv_screen_ids),
  ]);
  const reports = new Map((reps || []).map((r) => [r.cv_screen_id, recruiterSafeReport(r.report)]));
  const orgName = (role?.organizations as unknown as { name: string } | null)?.name;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-brand">Shared by {orgName}</p>
        <h1 className="font-serif text-3xl font-extrabold sm:text-[2.1rem]">{role?.title}</h1>
        <p className="text-sm text-muted">Read-only · available until {new Date(link.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</p>
      </div>
      {(screens || []).map((s) => {
        const r = reports.get(s.id);
        return (
          <section key={s.id} className="card space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              {s.match_pct != null ? <ScoreRing value={s.match_pct} label="CV match" size={64} /> : <span className="chip">Direct invite</span>}
              <div>
                <h2 className="font-serif text-2xl font-bold">{screenLabel(s)}</h2>
                <p className="text-sm text-muted">{s.summary}</p>
              </div>
            </div>
            {r ? <ReportView report={r} /> : <p className="text-sm text-muted">No interview yet.</p>}
          </section>
        );
      })}
    </div>
  );
}
