"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Question } from "@/lib/claude";
import BankEditor, { InterviewSettings } from "../bank-editor";
import { sendRequest } from "@/lib/client/send-request";

export default function NewRoleForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [jd, setJd] = useState("");
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [questionMode, setQuestionMode] = useState<"random" | "fixed">("random");
  const [interviewMode, setInterviewMode] = useState<"video" | "audio">("video");
  // Job posting end date: default 30 days, at most 45 days from today (dates in India time).
  const ymd = (days: number) => new Date(Date.now() + 5.5 * 3600000 + days * 86400000).toISOString().slice(0, 10);
  const [endsOn, setEndsOn] = useState(ymd(30));
  const [busy, setBusy] = useState<"" | "draft" | "save" | "lock">("");
  const [confirmLock, setConfirmLock] = useState(false);
  const [error, setError] = useState("");

  async function draft() {
    setBusy("draft");
    setError("");
    const res = await sendRequest("/api/employers/roles/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, jd }) });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(json.error || "Couldn't draft questions.");
    setQuestions(json.questions);
    setConfirmLock(false);
  }

  async function save(lock: boolean) {
    setBusy(lock ? "lock" : "save");
    setError("");
    const res = await sendRequest("/api/employers/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, jd, questions, lock, questionMode, interviewMode, endsOn }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy("");
      return setError(json.error || "Couldn't save the role.");
    }
    router.push(`/employers/roles/${json.id}?tab=screen`);
  }

  const areaCount = questions ? new Set(questions.map((q) => q.area)).size : 0;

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
        <div>
          <label className="label" htmlFor="ends-on">Posting end date</label>
          <input id="ends-on" type="date" className="input sm:max-w-xs" min={ymd(1)} max={ymd(45)} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
          <p className="mt-1 text-xs text-muted">Up to 45 days. When the posting ends, it closes and every candidate&apos;s CV is deleted; scores and interview reports stay. You can move the date or close it early.</p>
        </div>
        <button className={questions ? "btn-ghost" : "btn-primary"} disabled={busy !== "" || !title.trim() || jd.trim().length < 50} onClick={draft}>
          {busy === "draft" ? "Writing 18 questions… (about 30 seconds)" : questions ? "Draft the bank again" : "Draft the question bank"}
        </button>
      </div>

      {questions && (
        <div className="card space-y-5">
          <div>
            <h2 className="font-serif text-xl font-bold">Question bank</h2>
            <p className="text-sm text-muted">
              {questions.length} questions in {areaCount} skill areas. Each candidate is asked an intro, 8 questions from this bank covering every area, and 2 about their own CV. Edit anything; once locked, every candidate is measured on the same areas.
            </p>
          </div>
          <InterviewSettings questionMode={questionMode} interviewMode={interviewMode} onQuestionMode={setQuestionMode} onInterviewMode={setInterviewMode} />
          <BankEditor questions={questions} onChange={setQuestions} />

          {confirmLock ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
              <p>Locking can&apos;t be undone. Interviews for this role will use these {questions.length} questions.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn-primary" disabled={busy !== ""} onClick={() => save(true)}>{busy === "lock" ? "Locking…" : "Yes, lock and create role"}</button>
                <button className="btn-ghost" disabled={busy !== ""} onClick={() => setConfirmLock(false)}>Keep editing</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" disabled={busy !== ""} onClick={() => setConfirmLock(true)}>Lock bank &amp; create role</button>
              <button className="btn-ghost" disabled={busy !== ""} onClick={() => save(false)}>{busy === "save" ? "Saving…" : "Save as draft (lock later)"}</button>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
