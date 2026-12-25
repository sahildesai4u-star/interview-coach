import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { DECISION_LABEL, recruiterSafeReport, screenLabel, type BoardScreen } from "@/lib/employers-shared";
import { ScoreRing, scoreTone } from "@/components/report-view";

export const metadata = { title: "Compare candidates · Proveo" };

export default async function ComparePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ids?: string }> }) {
  const { id } = await params;
  const ids = ((await searchParams).ids || "").split(",").filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 3);
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/employers/roles/${id}`);

  const { data: role } = await supabase.from("org_roles").select("id, title, areas").eq("id", id).maybeSingle();
  if (!role || ids.length < 2) notFound();
  const [{ data: rows }, { data: reps }] = await Promise.all([
    supabase.from("cv_screens").select("id, org_role_id, candidate_name, candidate_email, storage_path, match_pct, summary, missing_must_haves, status, created_at, decision, rating, notes").eq("org_role_id", id).in("id", ids),
    supabase.from("org_interview_reports").select("cv_screen_id, report").in("cv_screen_id", ids),
  ]);
  const list = ids.map((x) => (rows || []).find((r) => r.id === x)).filter(Boolean) as BoardScreen[];
  const reports = new Map((reps || []).map((r) => [r.cv_screen_id, recruiterSafeReport(r.report)]));
  const areaNames = [...new Set([...(role.areas as string[]), ...[...reports.values()].flatMap((r) => r?.areas.map((a) => a.name) || [])])];

  const cell = "px-3 py-3 align-top sm:px-4";
  return (
    <div className="space-y-6">
      <Link href={`/employers/roles/${id}`} className="text-sm text-muted hover:text-ink">← {role.title}</Link>
      <h1 className="text-3xl font-bold sm:text-[2.1rem]">Compare candidates</h1>
      <div className="relative card overflow-x-auto !p-0">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-line">
              <td className="w-28 sm:w-44" />
              {list.map((s) => (
                <th key={s.id} className={`${cell} text-left`}>
                  <Link href={`/employers/candidates/${s.id}`} className="font-serif text-lg font-bold hover:text-brand">{screenLabel(s)}</Link>
                  <p className="text-xs font-normal text-muted">{s.decision ? DECISION_LABEL[s.decision] : "No decision yet"}{s.rating ? ` · ${"★".repeat(s.rating)}` : ""}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            <tr>
              <th className={`${cell} text-left text-muted`}>Scores</th>
              {list.map((s) => {
                const r = reports.get(s.id);
                return (
                  <td key={s.id} className={cell}>
                    <div className="flex gap-3">
                      {s.match_pct != null ? <ScoreRing value={s.match_pct} label="CV match" size={64} /> : <span className="chip">Direct invite</span>}
                      {r ? <ScoreRing value={r.overall_score} label="Interview" size={64} /> : <p className="self-center text-xs text-muted">Not interviewed</p>}
                    </div>
                  </td>
                );
              })}
            </tr>
            {(["answer_quality", "role_knowledge", "communication"] as const).map((k) => (
              <tr key={k}>
                <th className={`${cell} text-left font-normal text-muted`}>{k === "answer_quality" ? "Answer quality" : k === "role_knowledge" ? "Role knowledge" : "Communication"}</th>
                {list.map((s) => {
                  const r = reports.get(s.id);
                  return <td key={s.id} className={`${cell} font-semibold ${r ? scoreTone(r[k]) : "text-muted"}`}>{r ? r[k] : "–"}</td>;
                })}
              </tr>
            ))}
            {areaNames.map((a) => (
              <tr key={a}>
                <th className={`${cell} text-left font-normal text-muted`}>{a}</th>
                {list.map((s) => {
                  const v = reports.get(s.id)?.areas.find((x) => x.name === a);
                  return <td key={s.id} className={`${cell} font-semibold ${v ? scoreTone(v.score) : "text-muted"}`}>{v ? v.score : "–"}</td>;
                })}
              </tr>
            ))}
            <tr>
              <th className={`${cell} text-left text-muted`}>Summary</th>
              {list.map((s) => <td key={s.id} className={`${cell} text-muted`}>{reports.get(s.id)?.summary || s.summary}</td>)}
            </tr>
            <tr>
              <th className={`${cell} text-left text-muted`}>Strengths</th>
              {list.map((s) => <td key={s.id} className={cell}><ul className="space-y-1">{(reports.get(s.id)?.strengths || []).map((x) => <li key={x}>+ {x}</li>)}</ul></td>)}
            </tr>
            <tr>
              <th className={`${cell} text-left text-muted`}>Worth probing</th>
              {list.map((s) => <td key={s.id} className={cell}><ul className="space-y-1">{(reports.get(s.id)?.concerns || []).map((x) => <li key={x}>? {x}</li>)}</ul></td>)}
            </tr>
            <tr>
              <th className={`${cell} text-left text-muted`}>Missing must-haves</th>
              {list.map((s) => <td key={s.id} className={`${cell} text-xs`}>{s.missing_must_haves.join(", ") || "None found"}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Interview scores cover the same skill areas for every candidate, even when their questions differ. AI scores inform your decision; they don&apos;t make it.</p>
    </div>
  );
}
