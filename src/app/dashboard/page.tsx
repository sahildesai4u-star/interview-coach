import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { MODES, type InterviewMode } from "@/lib/config";
import type { CvSummary } from "@/lib/claude";
import StartButton from "./start-button";

export default async function Dashboard() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile?.onboarded) redirect("/onboarding");

  const { data: interviews } = await supabase
    .from("interviews")
    .select("id, mode, status, overall_score, paid, price_inr, target_role, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  const cv = profile.cv_summary as CvSummary | null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Hi{profile.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""} 👋</h1>
          <p className="text-sm text-muted">
            Practising for <b className="text-ink">{profile.target_role}</b>
          </p>
        </div>
        <Link href="/onboarding" className="btn-ghost !py-1.5">Edit profile / CV</Link>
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
                  <span className="text-sm font-bold">{m.priceInr ? `₹${m.priceInr}` : "Free"}</span>
                </div>
                <p className="mt-2 flex-1 text-sm text-muted">{m.blurb}</p>
                <div className="mt-4">
                  {m.available ? <StartButton mode={mode} /> : <span className="text-xs font-semibold text-accent">Coming soon</span>}
                </div>
              </div>
            );
          })}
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
                className="flex items-center justify-between px-5 py-3 hover:bg-paper"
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
