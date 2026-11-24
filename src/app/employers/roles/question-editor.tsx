"use client";

import { ORG_MAX_QUESTIONS } from "@/lib/config";
import type { Question } from "@/lib/claude";

/** Editable list of interview questions. Used when creating a role and while a role is still unlocked. */
export default function QuestionEditor({ questions, onChange }: { questions: Question[]; onChange: (q: Question[]) => void }) {
  function update(i: number, patch: Partial<Question>) {
    onChange(questions.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  }
  function remove(i: number) {
    onChange(questions.filter((_, idx) => idx !== i));
  }
  function add() {
    onChange([...questions, { id: `q${questions.length + 1}`, type: "role_specific", question: "", what_good_looks_like: "" }]);
  }

  return (
    <div className="space-y-3">
      {questions.map((q, i) => (
        <div key={i} className="rounded-xl border border-line bg-white p-3">
          <div className="flex items-start gap-2">
            <span className="mt-2 w-6 shrink-0 text-sm font-semibold text-muted">{i + 1}.</span>
            <textarea
              className="input min-h-16 flex-1"
              value={q.question}
              maxLength={500}
              onChange={(e) => update(i, { question: e.target.value })}
              aria-label={`Question ${i + 1}`}
            />
            <button type="button" className="mt-1 px-2 text-sm text-muted hover:text-red-600" onClick={() => remove(i)} aria-label={`Remove question ${i + 1}`}>
              Remove
            </button>
          </div>
          <details className="ml-8 mt-2 text-sm">
            <summary className="cursor-pointer text-brand">What a strong answer covers (only you see this)</summary>
            <textarea
              className="input mt-2 min-h-16"
              value={q.what_good_looks_like}
              maxLength={800}
              onChange={(e) => update(i, { what_good_looks_like: e.target.value })}
            />
          </details>
        </div>
      ))}
      {questions.length < ORG_MAX_QUESTIONS && (
        <button type="button" className="text-sm font-semibold text-brand" onClick={add}>
          + Add a question
        </button>
      )}
    </div>
  );
}
