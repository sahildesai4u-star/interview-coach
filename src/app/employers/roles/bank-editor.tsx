"use client";

import type { Question } from "@/lib/claude";

/** Edits a role's question bank, grouped by skill area. Each area needs at least one question. */
export default function BankEditor({ questions, onChange }: { questions: Question[]; onChange: (q: Question[]) => void }) {
  const areas = [...new Set(questions.map((q) => q.area || "General"))];

  const set = (next: Question[]) => onChange(next.map((q, i) => ({ ...q, id: `q${i + 1}` })));
  const update = (idx: number, patch: Partial<Question>) => set(questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  const remove = (idx: number) => set(questions.filter((_, i) => i !== idx));
  const renameArea = (from: string, to: string) => set(questions.map((q) => ((q.area || "General") === from ? { ...q, area: to } : q)));
  const addTo = (area: string) => {
    const lastIdx = questions.map((q) => q.area || "General").lastIndexOf(area);
    const next = [...questions];
    next.splice(lastIdx + 1, 0, { id: "", type: "situational", area, question: "", what_good_looks_like: "" });
    set(next);
  };
  const addArea = () => set([...questions, { id: "", type: "situational", area: `New area ${areas.length + 1}`, question: "", what_good_looks_like: "" }]);

  return (
    <div className="space-y-4">
      {areas.map((area, ai) => {
        const items = questions.map((q, i) => ({ q, i })).filter(({ q }) => (q.area || "General") === area);
        return (
          <section key={ai} className="rounded-2xl border border-line bg-deep p-4">
            <div className="mb-3 flex items-center gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-dark/25 text-xs font-bold text-brand">{ai + 1}</span>
              <input
                className="input !bg-transparent !px-2 !py-1 font-semibold"
                value={area}
                maxLength={60}
                aria-label={`Skill area ${ai + 1} name`}
                onChange={(e) => renameArea(area, e.target.value || "General")}
              />
              <span className="shrink-0 text-xs text-muted">{items.length} question{items.length === 1 ? "" : "s"}</span>
            </div>
            <div className="space-y-2">
              {items.map(({ q, i }) => (
                <div key={i} className="rounded-xl bg-surface p-3">
                  <div className="flex items-start gap-2">
                    <textarea
                      className="input field-sizing-content min-h-14 flex-1"
                      value={q.question}
                      maxLength={500}
                      onChange={(e) => update(i, { question: e.target.value })}
                      aria-label={`${area}: question`}
                    />
                    {items.length > 1 && (
                      <button type="button" className="rounded-lg px-2 py-2 text-xs text-muted hover:bg-raised hover:text-red-700" onClick={() => remove(i)}>Remove</button>
                    )}
                  </div>
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer py-1 text-xs text-brand">What a strong answer covers (only your team sees this)</summary>
                    <textarea aria-label={`${area}: what a strong answer covers`} className="input field-sizing-content mt-2 min-h-14" value={q.what_good_looks_like} maxLength={800} onChange={(e) => update(i, { what_good_looks_like: e.target.value })} />
                  </details>
                </div>
              ))}
            </div>
            <button type="button" className="mt-1 py-1.5 text-xs font-semibold text-brand-dark" onClick={() => addTo(area)}>+ Add a question to this area</button>
          </section>
        );
      })}
      {areas.length < 10 && <button type="button" className="py-1.5 text-sm font-semibold text-brand" onClick={addArea}>+ Add a skill area</button>}
    </div>
  );
}

/** Interview settings shared by the new-role form and the role's Questions tab. */
export function InterviewSettings({
  questionMode,
  interviewMode,
  onQuestionMode,
  onInterviewMode,
}: {
  questionMode: "random" | "fixed";
  interviewMode: "video" | "audio";
  onQuestionMode: (v: "random" | "fixed") => void;
  onInterviewMode: (v: "video" | "audio") => void;
}) {
  const opt = (on: boolean) => `flex-1 rounded-xl border p-3 text-left text-sm transition ${on ? "border-brand bg-brand-dark/15" : "border-line bg-deep hover:bg-raised"}`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <fieldset>
        <legend className="label">Questions each candidate gets</legend>
        <div className="flex gap-2">
          <button type="button" aria-pressed={questionMode === "random"} className={opt(questionMode === "random")} onClick={() => onQuestionMode("random")}>
            <b>Randomised</b>
            <span className="block text-xs text-muted">A different mix from the bank for each candidate, every area covered, plus 2 about their CV. Hard to share answers.</span>
          </button>
          <button type="button" aria-pressed={questionMode === "fixed"} className={opt(questionMode === "fixed")} onClick={() => onQuestionMode("fixed")}>
            <b>Same for everyone</b>
            <span className="block text-xs text-muted">Every candidate gets the identical set. No CV questions.</span>
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Interview type</legend>
        <div className="flex gap-2">
          <button type="button" aria-pressed={interviewMode === "video"} className={opt(interviewMode === "video")} onClick={() => onInterviewMode("video")}>
            <b>Video</b>
            <span className="block text-xs text-muted">Camera on, like a video panel. Candidates without a camera can switch to audio.</span>
          </button>
          <button type="button" aria-pressed={interviewMode === "audio"} className={opt(interviewMode === "audio")} onClick={() => onInterviewMode("audio")}>
            <b>Audio</b>
            <span className="block text-xs text-muted">Microphone only, like a phone round.</span>
          </button>
        </div>
      </fieldset>
    </div>
  );
}
