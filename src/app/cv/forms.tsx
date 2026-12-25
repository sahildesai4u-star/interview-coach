"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PayButton from "@/components/pay-button";
import { sendRequest } from "@/lib/client/send-request";

export function AtsCheckForm({ hasResult, canCheck, price, fullPrice }: { hasResult: boolean; canCheck: boolean; price: number; fullPrice: number }) {
  const router = useRouter();
  const [jd, setJd] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    const res = await sendRequest("/api/cv/ats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobDescription: jd }) });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error || "Failed.");
      return router.refresh();
    }
    router.refresh();
  }

  if (!canCheck) {
    return (
      <div className="space-y-3 rounded-xl bg-paper p-4">
        <p className="text-sm">You&apos;ve used this month&apos;s free check. You can buy one more check, or get the ATS-friendly rewrite below (it re-scores your new CV for you).</p>
        <div className="flex flex-wrap items-center gap-3">
          <PayButton body={{ atsCheck: true }} label={`Buy 1 more check · ₹${price}${price < fullPrice ? ` (was ₹${fullPrice})` : ""}`} />
          <a href="#rewrite" className="text-sm font-semibold text-brand">Get my ATS-friendly CV instead</a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {open && (
        <textarea className="input min-h-28" placeholder="Optional: paste a job description to check your CV against that exact job" value={jd} onChange={(e) => setJd(e.target.value)} />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className={hasResult ? "btn-ghost" : "btn-primary"} onClick={run}>
          {busy ? "Scoring your CV…" : hasResult ? "Check again" : "Get my ATS score"}
        </button>
        {!open && <button className="text-sm text-brand" onClick={() => setOpen(true)}>+ Match against a job description</button>}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function BuildCvForm() {
  const router = useRouter();
  const [jd, setJd] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function build() {
    setBusy(true);
    setError("");
    const res = await sendRequest("/api/cv/build", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobDescription: jd, notes }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return setError(json.error || "Failed.");
    }
    router.push(`/cv/${json.id}`);
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="label" htmlFor="cv-jd">Job description (optional, makes it much sharper)</label>
        <textarea id="cv-jd" className="input min-h-24" placeholder="Paste the job post you're applying to" value={jd} onChange={(e) => setJd(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="cv-notes">Anything to add? (optional)</label>
        <textarea
          id="cv-notes"
          className="input min-h-20"
          placeholder="e.g. Managed 18 agents; cut AHT by 12%; promoted to TL in 2023; new certification…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      {busy ? (
        <div className="flex items-center gap-3 rounded-xl bg-paper p-3 text-sm">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand/20 border-t-brand" />
          Rewriting your CV and re-scoring it… about 45 seconds.
        </div>
      ) : (
        <button className="btn-primary" onClick={build}>Build my CV</button>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
