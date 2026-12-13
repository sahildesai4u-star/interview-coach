import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { inactiveOrgMessage, screensBlocked, type Org, type OrgRole } from "@/lib/employers";
import type { BoardScreen } from "@/lib/employers-shared";
import { isOn } from "@/lib/switches";
import { createAdminClient } from "@/lib/supabase/admin";
import QuestionsPanel from "./questions-panel";
import Screening from "./screening";
import Board from "./board";
import InvitesList from "./invites-list";
import DirectInvite from "./direct-invite";
import TestsPanel from "./tests-panel";
import Shortlist, { type ShortlistRow } from "./shortlist";
import type { AssessmentResultData } from "@/components/assessment-result";
import type { CallResult } from "@/lib/assessments/call-shared";
import PostingDates from "./posting-dates";
import { roleOpen } from "@/lib/role-retention";

const TABS = [
  { id: "board", label: "Hiring board" },
  { id: "shortlist", label: "Shortlist" },
  { id: "screen", label: "CVs" },
  { id: "direct", label: "Invite by email" },
  { id: "tests", label: "Tests" },
  { id: "invites", label: "Invitations" },
  { id: "questions", label: "Questions" },
  { id: "jd", label: "Job description" },
] as const;

export default async function RolePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab: tabParam } = await searchParams;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/employers/roles/${id}`);

  // Row Level Security: someone outside the organization simply gets no row back.
  const { data: roleRow } = await supabase.from("org_roles").select("*").eq("id", id).maybeSingle();
  if (!roleRow) notFound();
  const role = roleRow as OrgRole;

  const [{ data: orgRow }, { data: screenRows }, { data: reportRows }, { data: inviteRows }, screeningOn, invitesOn, directOn, englishOn, aptitudeOn, typingOn, callOn, { data: testRows }] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", role.org_id).maybeSingle(),
    supabase
      .from("cv_screens")
      .select("id, org_role_id, candidate_name, candidate_email, storage_path, match_pct, summary, missing_must_haves, status, created_at, decision, rating, notes")
      .eq("org_role_id", id)
      .order("match_pct", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: true }),
    supabase.from("org_interview_reports").select("cv_screen_id, overall_score").eq("org_role_id", id),
    supabase.from("candidate_invites").select("id, token, cv_screen_id, email, email_status, sent_at, reminded_at, consent_at, interview_id, expires_at, created_at").eq("org_role_id", id).order("created_at", { ascending: false }),
    isOn("employer_screening"),
    isOn("employer_invites"),
    isOn("employer_direct_invites"),
    isOn("employer_english"),
    isOn("employer_aptitude"),
    isOn("employer_typing"),
    isOn("employer_call"),
    createAdminClient().from("assessments").select("id, token, kind, cv_screen_id, email, candidate_name, status, score, result, created_at, completed_at, expires_at").eq("org_role_id", id).eq("source", "employer").order("created_at", { ascending: false }),
  ]);
  const org = orgRow as Org | null;
  if (!org) notFound();
  const screens = (screenRows || []) as BoardScreen[];
  const scores = Object.fromEntries((reportRows || []).filter((r) => r.overall_score !== null).map((r) => [r.cv_screen_id, r.overall_score as number]));
  const tab = TABS.some((t) => t.id === tabParam) ? tabParam : screens.length ? "board" : "screen";

  const postingOpen = roleOpen(role);
  const blocked = screensBlocked(org) || !screeningOn || !postingOpen;
  const blockedMessage = !postingOpen
    ? "This posting has ended, so no more CVs can be added. Create a new posting to continue."
    : !screeningOn
    ? "CV screening is paused for maintenance. Please try again later."
    : org.status !== "active"
      ? inactiveOrgMessage(org)
      : "Your trial has no screens left. Contact us to continue.";

  const counts = {
    screened: screens.length,
    invited: screens.filter((s) => s.status !== "screened").length,
    interviewed: screens.filter((s) => s.status === "completed").length,
    shortlisted: screens.filter((s) => s.decision === "shortlisted" || s.decision === "hired").length,
  };
  const names = Object.fromEntries(screens.map((s) => [s.id, s.candidate_name || s.candidate_email || "Candidate"]));

  // Shortlist: one row per person (by CV screen, or by email for people sent tests directly), newest finished result per test.
  const shortlist: ShortlistRow[] = [];
  if (tab === "shortlist") {
    const byKey = new Map<string, ShortlistRow>();
    const screenById = new Map(screens.map((s) => [s.id, s]));
    const rowFor = (screenId: string | null, email: string | null, name: string | null) => {
      const key = screenId ? `s:${screenId}` : `e:${(email || "").toLowerCase()}`;
      let r = byKey.get(key);
      if (!r) {
        const sc = screenId ? screenById.get(screenId) : undefined;
        r = { key, name: sc?.candidate_name || name || sc?.candidate_email || email || "Candidate", email: sc?.candidate_email || email, screenId: sc ? sc.id : null, cvMatch: sc?.match_pct ?? null, interview: screenId ? scores[screenId] ?? null : null, call: null, english: null, typing: null, aptitude: null, verdict: null, availability: null, pending: 0, results: [] };
        byKey.set(key, r);
      }
      return r;
    };
    for (const sid of Object.keys(scores)) rowFor(sid, null, null);
    // Oldest first, so a newer finished result of the same test replaces an older one.
    for (const t of [...(testRows || [])].reverse()) {
      const r = rowFor(t.cv_screen_id && screenById.has(t.cv_screen_id) ? t.cv_screen_id : null, t.email, t.candidate_name);
      if (t.status !== "completed") {
        if (new Date(t.expires_at) > new Date()) r.pending += 1;
        continue;
      }
      if (!t.result) continue;
      const res = t.result as AssessmentResultData;
      if (res.kind === "call") {
        r.call = res.overall;
        r.verdict = res.verdict;
        r.availability = (res as CallResult).availability;
      } else if (res.kind === "english") r.english = res.overall;
      else if (res.kind === "aptitude") r.aptitude = res.overall;
      else if (res.kind === "typing") r.typing = { score: res.overall, wpm: res.net_wpm, accuracy: res.accuracy };
      r.results = [...r.results.filter((x) => x.kind !== res.kind), { kind: res.kind, result: res }];
    }
    shortlist.push(...byKey.values());
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/employers" className="text-sm text-muted hover:text-ink">← All roles</Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold sm:text-[2.1rem]">{role.title}</h1>
          <span className={`chip ${role.questions_locked ? "!bg-emerald-50 !text-emerald-700" : "!bg-amber-50 !text-amber-700"}`}>
            {role.questions_locked ? "Question bank locked" : "Question bank not locked"}
          </span>
          <span className="chip">{role.interview_mode === "video" ? "Video" : "Audio"} · {role.question_mode === "random" ? "randomised" : "same questions"}</span>
        </div>
        <div className="mt-3">
          <PostingDates roleId={role.id} endsAt={role.ends_at} createdAt={role.created_at} open={roleOpen(role)} deletedAt={role.cvs_deleted_at} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ["CVs screened", counts.screened],
              ["Invited", counts.invited],
              ["Interviewed", counts.interviewed],
              ["Shortlisted / hired", counts.shortlisted],
            ] as const
          ).map(([l, v], i) => (
            <div key={l} className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs text-muted">{l}</p>
              <p className="mt-1 font-serif text-3xl font-bold">{v}</p>
              <div className="mt-2 h-1 rounded-full bg-line">
                <div className="h-full rounded-full bg-brand" style={{ width: `${counts.screened ? Math.round((v / counts.screened) * 100) : 0}%`, opacity: 1 - i * 0.15 }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <nav aria-label="Role sections" className="sticky top-14 z-20 -mx-4 overflow-x-auto border-b border-line bg-paper/85 px-4 backdrop-blur-xl lg:top-0">
        <div className="flex w-fit gap-6">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={`/employers/roles/${id}?tab=${t.id}`}
              aria-current={tab === t.id ? "page" : undefined}
              className={`-mb-px whitespace-nowrap border-b-2 py-3.5 text-sm font-semibold transition ${tab === t.id ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink"}`}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </nav>

      {tab === "board" && (
        <Board roleId={id} threshold={role.threshold} locked={role.questions_locked} canInvite={invitesOn && org.status === "active" && postingOpen} screens={screens} scores={scores} />
      )}
      {tab === "screen" && <Screening roleId={id} initialThreshold={role.threshold} screens={screens} canScreen={!blocked} blockedMessage={blockedMessage} />}
      {tab === "direct" && (
        <DirectInvite
          roleId={id}
          defaultMode={role.interview_mode}
          canInvite={directOn && invitesOn && org.status === "active" && role.questions_locked && postingOpen}
          blockedMessage={!postingOpen ? "This posting has ended. Create a new posting to invite more candidates." : !directOn || !invitesOn ? "Invites are paused for maintenance. Please try again later." : org.status !== "active" ? inactiveOrgMessage(org) : "Lock the question bank first (Questions tab), so every candidate is measured the same way."}
        />
      )}
      {tab === "shortlist" && <Shortlist roleTitle={role.title} rows={shortlist} />}
      {tab === "tests" && (
        <TestsPanel
          roleId={id}
          callOn={callOn && org.status === "active" && postingOpen}
          englishOn={englishOn && org.status === "active" && postingOpen}
          aptitudeOn={aptitudeOn && org.status === "active" && postingOpen}
          typingOn={typingOn && org.status === "active" && postingOpen}
          candidates={screens.map((s) => ({ id: s.id, name: s.candidate_name || s.candidate_email || "Candidate", email: s.candidate_email }))}
          tests={testRows || []}
        />
      )}
      {tab === "invites" && <InvitesList invites={inviteRows || []} names={names} />}
      {tab === "questions" && (
        <QuestionsPanel roleId={id} initial={role.questions} locked={role.questions_locked} questionMode={role.question_mode} interviewMode={role.interview_mode} />
      )}
      {tab === "jd" && <p className="card whitespace-pre-wrap text-sm text-muted">{role.jd_text}</p>}
    </div>
  );
}
