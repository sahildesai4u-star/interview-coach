import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import type { Resume } from "@/lib/claude";
import PayButton from "@/components/pay-button";
import PrintButton from "./print-button";

function colour(s: number) {
  return s >= 75 ? "text-emerald-600" : s >= 55 ? "text-accent" : "text-red-600";
}

type Preview = { name: string; headline: string; summary: string; roles: number; skills: string[]; added_keywords: string[] };

export default async function CvBuildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");

  const { data: build } = await supabase.from("cv_builds").select("*").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!build) notFound();
  const { data: result } = build.paid
    ? await supabase.from("cv_build_results").select("resume").eq("build_id", id).eq("user_id", user.id).maybeSingle()
    : { data: null };
  const r = result?.resume as Resume | undefined;
  const p = build.preview as Preview;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex justify-between text-sm print:hidden">
        <Link href="/cv" className="text-muted hover:text-ink">← CV Studio</Link>
        <Link href="/support" className="text-muted hover:text-ink">Report a problem</Link>
      </div>

      <div className="card flex flex-col items-center gap-2 text-center print:hidden">
        <p className="text-sm text-muted">ATS score for {build.target_role}</p>
        <p className="text-5xl font-extrabold">
          <span className={colour(build.score_before ?? 0)}>{build.score_before}</span>
          <span className="mx-3 text-2xl text-muted">→</span>
          <span className={colour(build.score_after ?? 0)}>{build.score_after}</span>
        </p>
        <p className="text-sm text-muted">Your current CV → your new CV</p>
        {p?.added_keywords?.length > 0 && (
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {p.added_keywords.map((k) => <span key={k} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-700">+ {k}</span>)}
          </div>
        )}
      </div>

      {!build.paid && p && (
        <div className="card relative overflow-hidden">
          <p className="text-xl font-bold">{p.name}</p>
          <p className="text-sm text-muted">{p.headline}</p>
          <p className="mt-3 text-sm">{p.summary}</p>
          <div className="pointer-events-none mt-4 select-none space-y-2 blur-sm">
            <p className="font-semibold">SKILLS</p>
            <p className="text-sm">{p.skills.join(" • ")} • ••••• • ••••••</p>
            <p className="font-semibold">EXPERIENCE</p>
            {Array.from({ length: Math.min(3, p.roles) }).map((_, i) => (
              <div key={i} className="space-y-1">
                <p className="text-sm font-semibold">██████████ — █████████</p>
                <p className="text-sm">• ████████████████████████████████████</p>
                <p className="text-sm">• ███████████████████████████</p>
              </div>
            ))}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-gradient-to-t from-surface via-surface/95 to-transparent px-6 pb-6 pt-20 text-center">
            <p className="font-semibold">Unlock your full ATS-friendly CV</p>
            <p className="text-xs text-muted">Download as Word (best for job portals) and PDF</p>
            <PayButton body={{ cvBuildId: id }} label={`Unlock for ₹${build.price_inr}`} />
          </div>
        </div>
      )}

      {r && (
        <>
          <div className="flex flex-wrap gap-2 print:hidden">
            <a href={`/api/cv/${id}/docx`} className="btn-primary">Download Word (.docx)</a>
            <PrintButton />
          </div>

          {r.notes_for_candidate.length > 0 && (
            <div className="card print:hidden">
              <h2 className="font-semibold">Make it even stronger</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{r.notes_for_candidate.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          )}

          <article className="card sheet space-y-4 font-serif text-[13px] leading-relaxed print:border-0 print:p-0 print:shadow-none">
            <header className="text-center">
              <h1 className="text-2xl font-bold">{r.name}</h1>
              <p>{r.headline}</p>
              <p className="text-xs">{[r.contact.email, r.contact.phone, r.contact.location, r.contact.linkedin].filter(Boolean).join("  |  ")}</p>
            </header>
            <section>
              <h2 className="border-b border-ink/60 text-sm font-bold uppercase tracking-wide">Professional Summary</h2>
              <p className="mt-1">{r.summary}</p>
            </section>
            <section>
              <h2 className="border-b border-ink/60 text-sm font-bold uppercase tracking-wide">Skills</h2>
              <p className="mt-1">{r.skills.join("  •  ")}</p>
            </section>
            <section>
              <h2 className="border-b border-ink/60 text-sm font-bold uppercase tracking-wide">Experience</h2>
              {r.experience.map((e, i) => (
                <div key={i} className="mt-2">
                  <p><b>{e.title} — {e.company}</b>{e.location ? `, ${e.location}` : ""} <span className="float-right italic">{e.start} – {e.end}</span></p>
                  <ul className="ml-5 list-disc">{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
                </div>
              ))}
            </section>
            <section>
              <h2 className="border-b border-ink/60 text-sm font-bold uppercase tracking-wide">Education</h2>
              {r.education.map((e, i) => <p key={i} className="mt-1">{e.degree} — {e.institution}{e.year ? ` (${e.year})` : ""}</p>)}
            </section>
            {r.certifications.length > 0 && (
              <section>
                <h2 className="border-b border-ink/60 text-sm font-bold uppercase tracking-wide">Certifications</h2>
                <ul className="ml-5 mt-1 list-disc">{r.certifications.map((c) => <li key={c}>{c}</li>)}</ul>
              </section>
            )}
            {r.extras.map((x) => (
              <section key={x.heading}>
                <h2 className="border-b border-ink/60 text-sm font-bold uppercase tracking-wide">{x.heading}</h2>
                <ul className="ml-5 mt-1 list-disc">{x.items.map((it) => <li key={it}>{it}</li>)}</ul>
              </section>
            ))}
          </article>
        </>
      )}
    </div>
  );
}
