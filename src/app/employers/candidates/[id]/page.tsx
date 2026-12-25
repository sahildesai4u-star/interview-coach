import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { recruiterSafeReport, screenLabel, type BoardScreen } from "@/lib/employers-shared";
import { ReportView, ScoreRing } from "@/components/report-view";
import CandidateActions from "./actions";

export const metadata = { title: "Candidate · Proveo" };

export default async function CandidatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/employers/candidates/${id}`);

  // Everything below is read through Row Level Security: only the candidate's own organization can see it.
  const { data: row } = await supabase
    .from("cv_screens")
    .select("id, org_role_id, candidate_name, candidate_email, storage_path, match_pct, summary, missing_must_haves, status, created_at, decision, rating, notes")
    .eq("id", id)
    .maybeSingle();
  if (!row) notFound();
  const s = row as BoardScreen;

  const [{ data: role }, { data: rep }, { data: invite }] = await Promise.all([
    supabase.from("org_roles").select("id, title").eq("id", s.org_role_id).single(),
    supabase.from("org_interview_reports").select("report, created_at").eq("cv_screen_id", id).maybeSingle(),
    supabase.from("candidate_invites").select("email_status, sent_at, expires_at, consent_at, interview_id").eq("cv_screen_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const report = recruiterSafeReport(rep?.report);

  return (
    <div className="space-y-6">
      <Link href={`/employers/roles/${s.org_role_id}`} className="text-sm text-muted hover:text-ink">← {role?.title || "Role"}</Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-[2.1rem]">{screenLabel(s)}</h1>
          <p className="text-sm text-muted">{s.candidate_email || "No email on CV"} · screened {new Date(s.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
        </div>
        <a href={`/api/employers/screens/${s.id}/cv`} target="_blank" rel="noopener noreferrer" className="btn-ghost">Open CV ↗</a>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="card space-y-3">
            <div className="flex items-center gap-4">
              {s.match_pct != null && <ScoreRing value={s.match_pct} label="CV match" />}
              <div>
                <h2 className="font-semibold">CV against the job description</h2>
                <p className="text-sm text-muted">{s.summary}</p>
              </div>
            </div>
            {s.missing_must_haves.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted">Must-haves not shown on the CV</p>
                <div className="mt-1 flex flex-wrap gap-1.5">{s.missing_must_haves.map((m) => <span key={m} className="chip">{m}</span>)}</div>
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="mb-4 font-semibold">AI interview</h2>
            {report ? (
              <ReportView report={report} />
            ) : invite ? (
              <p className="text-sm text-muted">
                {invite.interview_id ? "The candidate has started the interview. The report appears here when they finish." : `Invited${invite.sent_at ? ` on ${new Date(invite.sent_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}. Not started yet. The invitation is valid until ${new Date(invite.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.`}
              </p>
            ) : (
              <p className="text-sm text-muted">Not invited yet. Select the candidate on the hiring board and choose &ldquo;Invite to interview&rdquo;.</p>
            )}
          </section>
        </div>

        <aside className="card h-fit lg:sticky lg:top-24">
          <CandidateActions id={s.id} decision={s.decision} rating={s.rating} notes={s.notes} email={s.candidate_email} />
        </aside>
      </div>
    </div>
  );
}
