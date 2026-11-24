"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Question } from "@/lib/claude";
import QuestionEditor from "../question-editor";

export default function NewRoleForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [jd, setJd] = useState("");
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [busy, setBusy] = useState<"" | "draft" | "save" | "lock">("");
  const [confirmLock, setConfirmLock] = useState(false);
  const [error, setError] = useState("");

  async function draft() {
    setBusy("draft");
    setError("");
    const res = await fetch("/api/employers/roles/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, jd }) });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(json.error || "Couldn't draft questions.");
    setQuestions(json.questions);
    setConfirmLock(false);
  }

  async function save(lock: boolean) {
    setBusy(lock ? "lock" : "save");
    setError("");
    const res = await fetch("/api/employers/roles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, jd, questions, lock }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy("");
      return setError(json.error || "Couldn't save the role.");
    }
    router.push(`/employers/roles/${json.id}`);
  }

  return (
    <div className="space-y-6">
      <div className="card space-y-4">
        <div>
          <label className="label" htmlFor="title">Job title</label>
          <input id="title" className="input" maxLength={150} placeholder="e.g. Team Leader – Banking Operations" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="jd">Job description</label>
          <textarea id="jd" className="input min-h-48" placeholder="Paste the full job description. Mark must-have requirements clearly: CVs are scored against them." value={jd} onChange={(e) => setJd(e.target.value)} />
          <p className="mt-1 text-xs text-muted">{jd.length.toLocaleString()} / 12,000 characters</p>
        </div>
        <button className={questions ? "btn-ghost" : "btn-primary"} disabled={busy !== "" || !title.trim() || jd.trim().length < 50} onClick={draft}>
          {busy === "draft" ? "Drafting questions…" : questions ? "Draft again" : "Draft interview questions"}
        </button>
      </div>

      {questions && (
        <div className="card space-y-4">
          <div>
            <h2 className="font-semibold">Interview questions</h2>
            <p className="text-sm text-muted">Edit anything. Once locked, every candidate gets exactly these questions, so results are comparable.</p>
          </div>
          <QuestionEditor questions={questions} onChange={setQuestions} />

          {confirmLock ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
              <p>Locking can&apos;t be undone. Candidates will all be asked these {questions.length} questions.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn-primary" disabled={busy !== ""} onClick={() => save(true)}>
                  {busy === "lock" ? "Locking…" : "Yes, lock and create role"}
                </button>
                <button className="btn-ghost" disabled={busy !== ""} onClick={() => setConfirmLock(false)}>Keep editing</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" disabled={busy !== ""} onClick={() => setConfirmLock(true)}>Lock questions &amp; create role</button>
              <button className="btn-ghost" disabled={busy !== ""} onClick={() => save(false)}>
                {busy === "save" ? "Saving…" : "Save as draft (lock later)"}
              </button>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
