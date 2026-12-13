import type { CallResult } from "@/lib/assessments/call-shared";

// Shows a finished test result. Used for the candidate's own English result and in the employer's view.
type EnglishRes = { kind: "english"; overall: number; band: string; reading: number; repeating: number; speaking: { grammar: number; vocabulary: number; fluency: number; relevance: number; score: number; feedback: string }; note?: string };
type AptRes = { kind: "aptitude"; overall: number; band: string; correct: number; total: number; unanswered: number; sections: { section: string; correct: number; total: number; pct: number }[] };
type TypingRes = { kind: "typing"; overall: number; band: string; net_wpm: number; gross_wpm: number; accuracy: number; minutes: number; words_typed: number; words_correct: number; flagged?: string };
export type AssessmentResultData = EnglishRes | AptRes | TypingRes | CallResult;

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs"><span>{label}</span><span className="font-semibold">{value}</span></div>
      <div className="mt-1 h-1.5 rounded-full bg-line"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(2, Math.min(100, value))}%` }} /></div>
    </div>
  );
}

const SKILL_LABELS: [keyof CallResult["skills"], string][] = [
  ["opening", "Opening and verification"],
  ["empathy", "Listening and empathy"],
  ["problem_solving", "Solving the problem"],
  ["clarity", "Clear speaking"],
  ["call_control", "Call control and closing"],
];

function CallView({ result, showNote, forEmployer }: { result: CallResult; showNote: boolean; forEmployer: boolean }) {
  const av = result.availability;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <p className="font-serif text-5xl font-bold">{result.overall}<span className="text-lg text-muted"> / 100</span></p>
        <span className="chip mb-2">{result.verdict}</span>
        <span className="mb-2 text-xs text-muted">{result.lang === "hinglish" ? "Hinglish calls" : "English calls"}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {SKILL_LABELS.map(([k, label]) => <Bar key={k} label={label} value={result.skills[k]} />)}
      </div>
      {(result.strengths.length > 0 || result.improve.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {result.strengths.length > 0 && <div className="rounded-xl bg-deep p-3 text-sm"><p className="mb-1 text-xs font-semibold text-muted">Did well</p><ul className="space-y-1">{result.strengths.map((x) => <li key={x}>• {x}</li>)}</ul></div>}
          {result.improve.length > 0 && <div className="rounded-xl bg-deep p-3 text-sm"><p className="mb-1 text-xs font-semibold text-muted">To improve</p><ul className="space-y-1">{result.improve.map((x) => <li key={x}>• {x}</li>)}</ul></div>}
        </div>
      )}
      {forEmployer && av && (
        <div className="rounded-xl border border-line p-3 text-sm">
          <p className="mb-1 text-xs font-semibold text-muted">Availability</p>
          <p>Night shifts: <b>{av.night}</b> · Rotational: <b>{av.rotational}</b> · Joining: <b>{av.joining}</b></p>
          <p>Lives in: <b>{av.location}</b>{av.pay ? <> · Expects: <b>₹{av.pay.toLocaleString("en-IN")}</b> a month</> : null}</p>
          {av.languages.length > 0 && <p>Languages: {av.languages.join(", ")}</p>}
        </div>
      )}
      <div className="space-y-2">
        {result.calls.map((c, i) => (
          <details key={c.scenario} className="rounded-xl border border-line p-3 text-sm">
            <summary className="cursor-pointer"><b>Call {i + 1}: {c.title}</b> · {c.score}/100{c.typed_turns ? ` · ${c.typed_turns} typed` : ""}</summary>
            <p className="mt-2">{c.summary}</p>
            {c.evidence && <p className="mt-1 text-muted">&ldquo;{c.evidence}&rdquo;</p>}
            {c.transcript.length > 0 && (
              <div className="mt-2 space-y-1 rounded-lg bg-deep p-2 text-xs">
                {c.transcript.map((t, j) => <p key={j}><b>{t.who === "agent" ? (forEmployer ? "Candidate" : "You") : "Customer"}{t.typed ? " (typed)" : ""}:</b> {t.text || "(nothing heard)"}</p>)}
              </div>
            )}
          </details>
        ))}
      </div>
      {result.flagged && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{result.flagged}</p>}
      {showNote && <p className="text-xs text-muted">{result.note}</p>}
    </div>
  );
}

export default function AssessmentResult({ result, showNote = true, forEmployer = false }: { result: AssessmentResultData; showNote?: boolean; forEmployer?: boolean }) {
  if (result.kind === "call") return <CallView result={result} showNote={showNote} forEmployer={forEmployer} />;
  if (result.kind === "typing") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <p className="font-serif text-5xl font-bold">{result.net_wpm}<span className="text-lg text-muted"> words per minute</span></p>
          <span className="chip mb-2">{result.band}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-deep p-3"><p className="text-xs text-muted">Accuracy</p><p className="font-serif text-2xl font-bold">{result.accuracy}%</p></div>
          <div className="rounded-xl bg-deep p-3"><p className="text-xs text-muted">Typing speed (before errors)</p><p className="font-serif text-2xl font-bold">{result.gross_wpm} wpm</p></div>
          <div className="rounded-xl bg-deep p-3"><p className="text-xs text-muted">Test length</p><p className="font-serif text-2xl font-bold">{result.minutes} min</p></div>
        </div>
        <p className="text-sm text-muted">{result.words_correct} of {result.words_typed} words typed correctly. Speed counts correct words only (5 characters = 1 word). Many data entry and back-office roles ask for 30 to 40 words per minute with 95% accuracy.</p>
        {result.flagged && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{result.flagged}</p>}
      </div>
    );
  }
  if (result.kind === "english") {
    return (
      <div className="space-y-4">
        <div className="flex items-end gap-3">
          <p className="font-serif text-5xl font-bold">{result.overall}<span className="text-lg text-muted"> / 100</span></p>
          <span className="chip mb-2">{result.band}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Bar label="Reading aloud (clarity)" value={result.reading} />
          <Bar label="Listen and repeat" value={result.repeating} />
          <Bar label="Speaking: grammar" value={result.speaking.grammar} />
          <Bar label="Speaking: vocabulary" value={result.speaking.vocabulary} />
          <Bar label="Speaking: fluency" value={result.speaking.fluency} />
          <Bar label="Speaking: relevance" value={result.speaking.relevance} />
        </div>
        {result.speaking.feedback && <p className="rounded-xl bg-deep p-3 text-sm">{result.speaking.feedback}</p>}
        {showNote && result.note && <p className="text-xs text-muted">{result.note}</p>}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <p className="font-serif text-5xl font-bold">{result.overall}<span className="text-lg text-muted"> / 100</span></p>
        <span className="chip mb-2">{result.band}</span>
      </div>
      <p className="text-sm text-muted">{result.correct} of {result.total} correct{result.unanswered ? ` · ${result.unanswered} not answered` : ""}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {result.sections.map((s) => <Bar key={s.section} label={`${s.section[0].toUpperCase()}${s.section.slice(1)} (${s.correct}/${s.total})`} value={s.pct} />)}
      </div>
    </div>
  );
}
