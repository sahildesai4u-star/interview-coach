"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Question } from "@/lib/claude";
import BankEditor, { InterviewSettings } from "../bank-editor";
import { sendRequest } from "@/lib/client/send-request";

/** A role's question bank (editable until locked) and its interview settings (changeable any time). */
export default function QuestionsPanel({
  roleId,
  initial,
  locked,
  questionMode: qm,
  interviewMode: im,
}: {
  roleId: string;
  initial: Question[];
  locked: boolean;
  questionMode: "random" | "fixed";
  interviewMode: "video" | "audio";
}) {
  const router = useRouter();
  const [questions, setQuestions] = useState(initial);
  const [questionMode, setQuestionMode] = useState(qm);
  const [interviewMode, setInterviewMode] = useState(im);
  const [busy, setBusy] = useState<"" | "save" | "lock" | "settings">("");
  const [confirmLock, setConfirmLock] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function patch(body: Record<string, unknown>, kind: "save" | "lock" | "settings") {
    setBusy(kind);
    setError("");
    setMessage("");
    const res = await sendRequest(`/api/employers/roles/${roleId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(json.error || "Couldn't save.");
    setConfirmLock(false);
    setMessage(kind === "lock" ? "Question bank locked." : "Saved.");
    router.refresh();
  }

  const areas = [...new Set(initial.map((q) => q.area || "General"))];

  return (
    <div className="space-y-6">
      <div className="card space-y-4">
        <h2 className="font-semibold">Interview settings</h2>
        <InterviewSettings questionMode={questionMode} interviewMode={interviewMode} onQuestionMode={setQuestionMode} onInterviewMode={setInterviewMode} />
        <div className="flex items-center gap-3">
          <button className="btn-ghost shrink-0" disabled={busy !== "" || (questionMode === qm && interviewMode === im)} onClick={() => patch({ questionMode, interviewMode }, "settings")}>
            {busy === "settings" ? "Saving…" : "Save settings"}
          </button>
          <p className="text-xs text-muted">Applies to invitations sent from now on.</p>
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-semibold">Question bank · {initial.length} questions in {areas.length} areas</h2>
          <p className="text-sm text-muted">Each candidate gets an intro, 8 questions covering every area, {questionMode === "random" ? "and 2 about their own CV" : "the same for everyone"}.</p>
        </div>
        {locked ? (
          <div className="space-y-3">
            {areas.map((a) => (
              <section key={a} className="rounded-2xl bg-deep p-4">
                <p className="mb-2 text-sm font-semibold text-brand-dark">{a}</p>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm">
                  {initial.filter((q) => (q.area || "General") === a).map((q) => (
                    <li key={q.id}>{q.question}{q.what_good_looks_like && <span className="block text-xs text-muted">Strong answer: {q.what_good_looks_like}</span>}</li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        ) : (
          <>
            <BankEditor questions={questions} onChange={setQuestions} />
            {confirmLock ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
                <p>Locking can&apos;t be undone. Interviews will use these {questions.length} questions.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn-primary" disabled={busy !== ""} onClick={() => patch({ questions, lock: true }, "lock")}>{busy === "lock" ? "Locking…" : "Yes, lock the bank"}</button>
                  <button className="btn-ghost" disabled={busy !== ""} onClick={() => setConfirmLock(false)}>Keep editing</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button className="btn-ghost" disabled={busy !== ""} onClick={() => patch({ questions }, "save")}>{busy === "save" ? "Saving…" : "Save changes"}</button>
                <button className="btn-primary" disabled={busy !== ""} onClick={() => setConfirmLock(true)}>Lock the bank</button>
              </div>
            )}
          </>
        )}
        {message && <p className="text-sm text-emerald-700">{message}</p>}
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      </div>
    </div>
  );
}
