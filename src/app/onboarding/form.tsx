"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EXPERIENCE_LEVELS } from "@/lib/config";

type Initial = {
  full_name: string;
  target_role: string;
  experience_level: string;
  industry: string;
  interview_language: string;
  interview_date: string;
  hasCv: boolean;
};

export default function OnboardingForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/profile", { method: "POST", body: new FormData(e.currentTarget) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Something went wrong.");
      setBusy(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card mt-6 space-y-5">
      <div>
        <label className="label" htmlFor="full_name">Your name</label>
        <input id="full_name" name="full_name" className="input" defaultValue={initial.full_name} />
      </div>

      <div>
        <label className="label" htmlFor="target_role">Role you're interviewing for *</label>
        <input
          id="target_role"
          name="target_role"
          required
          className="input"
          placeholder="e.g. Team Leader – Customer Support, Banking Operations"
          defaultValue={initial.target_role}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="experience_level">Experience *</label>
          <select id="experience_level" name="experience_level" required className="input" defaultValue={initial.experience_level}>
            <option value="" disabled>Select</option>
            {EXPERIENCE_LEVELS.map((l) => (
              <option key={l.value} value={l.value}>{l.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="interview_language">Interview language</label>
          <select id="interview_language" name="interview_language" className="input" defaultValue={initial.interview_language}>
            <option>English</option>
            <option>Hinglish (Hindi + English)</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="industry">Industry (optional)</label>
          <input id="industry" name="industry" className="input" placeholder="e.g. BPO, Banking, IT services" defaultValue={initial.industry} />
        </div>
        <div>
          <label className="label" htmlFor="interview_date">Real interview date (optional)</label>
          <input id="interview_date" name="interview_date" type="date" className="input" defaultValue={initial.interview_date} />
          <p className="mt-1 text-xs text-muted">We&apos;ll count down and plan your practice around it.</p>
        </div>
      </div>

      <div>
        <label className="label">Your latest CV {initial.hasCv ? "(optional — one is on file)" : "*"}</label>
        <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line bg-paper p-6 text-center text-sm hover:border-brand">
          <span className="font-semibold text-brand">{fileName || "Choose PDF or Word file"}</span>
          <span className="text-xs text-muted">Max 5 MB · stays private to you</span>
          <span className="text-xs text-muted">Your account is linked to the name on your CV — one person per account.</span>
          <input
            type="file"
            name="cv"
            accept=".pdf,.docx"
            className="hidden"
            required={!initial.hasCv}
            onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
          />
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button disabled={busy} className="btn-primary w-full">
        {busy ? "Reading your CV…" : "Save and continue"}
      </button>
    </form>
  );
}
