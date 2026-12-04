// Shows a finished test result. Used for the candidate's own English result and in the employer's view.
type EnglishRes = { kind: "english"; overall: number; band: string; reading: number; repeating: number; speaking: { grammar: number; vocabulary: number; fluency: number; relevance: number; score: number; feedback: string }; note?: string };
type AptRes = { kind: "aptitude"; overall: number; band: string; correct: number; total: number; unanswered: number; sections: { section: string; correct: number; total: number; pct: number }[] };
type TypingRes = { kind: "typing"; overall: number; band: string; net_wpm: number; gross_wpm: number; accuracy: number; minutes: number; words_typed: number; words_correct: number; flagged?: string };
export type AssessmentResultData = EnglishRes | AptRes | TypingRes;

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs"><span>{label}</span><span className="font-semibold">{value}</span></div>
      <div className="mt-1 h-1.5 rounded-full bg-line"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(2, Math.min(100, value))}%` }} /></div>
    </div>
  );
}

export default function AssessmentResult({ result, showNote = true }: { result: AssessmentResultData; showNote?: boolean }) {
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
