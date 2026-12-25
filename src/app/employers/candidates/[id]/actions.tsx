"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DECISION_LABEL, type Decision } from "@/lib/employers-shared";
import { sendRequest } from "@/lib/client/send-request";

/** The recruiter's own controls for one candidate: decision, rating, notes, email. Nothing here is automated. */
export default function CandidateActions({
  id,
  decision,
  rating,
  notes,
  email,
}: {
  id: string;
  decision: Decision | null;
  rating: number | null;
  notes: string | null;
  email: string | null;
}) {
  const router = useRouter();
  const [text, setText] = useState(notes || "");
  const [mail, setMail] = useState(email || "");
  const [saving, setSaving] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function patch(body: Record<string, unknown>, what: string) {
    setSaving(what);
    setError("");
    setMsg("");
    const res = await sendRequest(`/api/employers/screens/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setSaving("");
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error || "Couldn't save.");
    setMsg("Saved.");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="label">Your decision</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(DECISION_LABEL) as Decision[]).map((d) => (
            <button
              key={d}
              aria-pressed={decision === d}
              disabled={saving !== ""}
              onClick={() => patch({ decision: decision === d ? null : d }, "decision")}
              className={decision === d ? "btn-primary !py-1.5" : "btn-ghost !py-1.5"}
            >
              {DECISION_LABEL[d]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">Your rating</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n === 1 ? "" : "s"}`}
              onClick={() => patch({ rating: rating === n ? null : n }, "rating")}
              className={`text-2xl leading-none ${rating && n <= rating ? "text-amber-600" : "text-line hover:text-muted"}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="notes">Team notes</label>
        <textarea id="notes" className="input min-h-28" maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Only your team sees these." />
        <button className="btn-ghost mt-2 !py-1.5" disabled={saving !== "" || text === (notes || "")} onClick={() => patch({ notes: text }, "notes")}>{saving === "notes" ? "Saving…" : "Save notes"}</button>
      </div>
      <div>
        <label className="label" htmlFor="email">Candidate email</label>
        <div className="flex gap-2">
          <input id="email" type="email" className="input" value={mail} onChange={(e) => setMail(e.target.value)} />
          <button className="btn-ghost !py-1.5" disabled={saving !== "" || !mail || mail === (email || "")} onClick={() => patch({ email: mail }, "email")}>Save</button>
        </div>
      </div>
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
