import type { EmployerReportFull } from "@/lib/employers-shared";

export function scoreTone(n: number) {
  if (n >= 80) return "text-emerald-700";
  if (n >= 60) return "text-amber-700";
  return "text-slate-600";
}

export function ScoreRing({ value, label, size = 76 }: { value: number; label?: string; size?: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 76 76" width={size} height={size} role="img" aria-label={`${label || "Score"}: ${value} out of 100`}>
        <circle cx="38" cy="38" r={r} fill="none" stroke="var(--color-line)" strokeWidth="7" />
        <circle cx="38" cy="38" r={r} fill="none" stroke="var(--color-brand)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 38 38)" />
        <text x="38" y="44" textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--color-ink)">{value}</text>
      </svg>
      {label && <p className="mt-1 text-xs text-muted">{label}</p>}
    </div>
  );
}

export function Bar({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className={`font-semibold ${scoreTone(value)}`}>{value}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-brand" style={{ width: `${value}%` }} />
      </div>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

/** A recruiter-facing interview report. Receives only recruiterSafeReport() output. */
export function ReportView({ report, showTranscript = true }: { report: EmployerReportFull; showTranscript?: boolean }) {
  const notes = new Map(report.per_question.map((p) => [p.id, p]));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-6">
        <ScoreRing value={report.overall_score} label="Overall" size={92} />
        <div className="grid flex-1 grid-cols-3 gap-3">
          <ScoreRing value={report.answer_quality} label="Answer quality" />
          <ScoreRing value={report.role_knowledge} label="Role knowledge" />
          <ScoreRing value={report.communication} label="Communication" />
        </div>
      </div>
      <p className="rounded-2xl bg-deep p-4 text-sm leading-relaxed">{report.summary}</p>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">By skill area</p>
          {report.areas.map((a) => <Bar key={a.name} label={a.name} value={a.score} note={a.comment} />)}
        </div>
        <div className="space-y-4">
          {report.strengths.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Strengths</p>
              <ul className="mt-1 space-y-1 text-sm">{report.strengths.map((s) => <li key={s}><span className="text-emerald-700">+</span> {s}</li>)}</ul>
            </div>
          )}
          {report.concerns.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Worth probing</p>
              <ul className="mt-1 space-y-1 text-sm">{report.concerns.map((s) => <li key={s}><span className="text-amber-700">?</span> {s}</li>)}</ul>
            </div>
          )}
          <p className="text-xs text-muted">
            {report.integrity.answered} of {report.integrity.total} questions answered · {report.integrity.mode} interview
            {report.integrity.tab_switches > 0 && <> · left the interview tab {report.integrity.tab_switches} time{report.integrity.tab_switches === 1 ? "" : "s"} (for information only)</>}
            {report.integrity.typed_answers > 0 && <> · {report.integrity.typed_answers} answer{report.integrity.typed_answers === 1 ? "" : "s"} typed instead of spoken</>}
          </p>
        </div>
      </div>

      {showTranscript && (
        <details className="rounded-2xl border border-line">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Questions and answers ({report.transcript.length})</summary>
          <ol className="divide-y divide-line">
            {report.transcript.map((t, i) => {
              const n = notes.get(t.id);
              return (
                <li key={t.id} className="space-y-1.5 px-4 py-4 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">{i + 1}. {t.question}</p>
                    {n && <span className={`shrink-0 font-semibold ${scoreTone(n.score)}`}>{n.score}</span>}
                  </div>
                  {t.area && <p className="text-xs text-brand">{t.area}</p>}
                  <p className="whitespace-pre-wrap rounded-xl bg-deep p-3 text-muted">{t.answer || "(no answer)"}</p>
                  {n?.note && <p className="text-xs text-muted">{n.note}</p>}
                </li>
              );
            })}
          </ol>
        </details>
      )}
      <p className="text-xs text-muted">AI assessment of the candidate&apos;s words only. Appearance, voice and body language are not scored. Use it to inform, not replace, your judgement.</p>
    </div>
  );
}
