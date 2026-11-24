"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Question } from "@/lib/claude";
import QuestionEditor from "../question-editor";

/** Shows a role's interview questions. Editable until locked; locking is permanent. */
export default function QuestionsPanel({ roleId, initial, locked }: { roleId: string; initial: Question[]; locked: boolean }) {
  const router = useRouter();
  const [questions, setQuestions] = useState(initial);
  const [busy, setBusy] = useState<"" | "save" | "lock">("");
  const [confirmLock, setConfirmLock] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function patch(body: Record<string, unknown>, kind: "save" | "lock") {
    setBusy(kind);
    setError("");
    setMessage("");
    const res = await fetch(`/api/employers/roles/${roleId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(json.error || "Couldn't save.");
    setConfirmLock(false);
    setMessage(kind === "lock" ? "Questions locked." : "Saved.");
    router.refresh();
  }

  if (locked) {
    return (
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        {initial.map((q) => <li key={q.id}>{q.question}</li>)}
      </ol>
    );
  }

  return (
    <div className="space-y-4">
      <QuestionEditor questions={questions} onChange={setQuestions} />
      {confirmLock ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
          <p>Locking can&apos;t be undone. Candidates will all be asked these {questions.length} questions.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-primary" disabled={busy !== ""} onClick={() => patch({ questions, lock: true }, "lock")}>
              {busy === "lock" ? "Locking…" : "Yes, lock questions"}
            </button>
            <button className="btn-ghost" disabled={busy !== ""} onClick={() => setConfirmLock(false)}>Keep editing</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-ghost" disabled={busy !== ""} onClick={() => patch({ questions }, "save")}>{busy === "save" ? "Saving…" : "Save changes"}</button>
          <button className="btn-primary" disabled={busy !== ""} onClick={() => setConfirmLock(true)}>Lock questions</button>
        </div>
      )}
      {message && <p className="text-sm text-emerald-700">{message}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
