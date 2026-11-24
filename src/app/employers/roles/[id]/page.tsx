import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { inactiveOrgMessage, screensBlocked, type Org, type OrgRole, type CvScreenRow } from "@/lib/employers";
import QuestionsPanel from "./questions-panel";
import Screening from "./screening";

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/employers/roles/${id}`);

  // Row Level Security: someone outside the organization simply gets no row back.
  const { data: roleRow } = await supabase.from("org_roles").select("*").eq("id", id).maybeSingle();
  if (!roleRow) notFound();
  const role = roleRow as OrgRole;

  const [{ data: orgRow }, { data: screenRows }] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", role.org_id).maybeSingle(),
    supabase
      .from("cv_screens")
      .select("id, org_role_id, candidate_name, candidate_email, storage_path, match_pct, summary, missing_must_haves, status, created_at")
      .eq("org_role_id", id)
      .order("match_pct", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: true }),
  ]);
  const org = orgRow as Org | null;
  if (!org) notFound();
  const screens = (screenRows || []) as CvScreenRow[];

  const blocked = screensBlocked(org);
  const blockedMessage =
    org.status !== "active"
      ? inactiveOrgMessage(org)
      : "Your trial has no screens left. Contact us to continue.";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link href="/employers" className="text-sm text-muted hover:text-ink">← All roles</Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{role.title}</h1>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${role.questions_locked ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
            {role.questions_locked ? "Questions locked" : "Questions not locked yet"}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted">
          {org.name} · {org.used_screens} of {org.included_screens} CV screens used{org.plan === "trial" ? " (trial)" : ""}
        </p>
      </div>

      <details className="card">
        <summary className="cursor-pointer font-semibold">Interview questions ({role.questions.length})</summary>
        <div className="mt-4">
          <QuestionsPanel roleId={role.id} initial={role.questions} locked={role.questions_locked} />
        </div>
      </details>

      <details className="card">
        <summary className="cursor-pointer font-semibold">Job description</summary>
        <p className="mt-3 whitespace-pre-wrap text-sm text-muted">{role.jd_text}</p>
      </details>

      <Screening roleId={role.id} initialThreshold={role.threshold} screens={screens} canScreen={!blocked} blockedMessage={blockedMessage} />
    </div>
  );
}
