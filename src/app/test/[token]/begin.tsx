"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

export default function BeginTest({ token, needsConsent, orgName, kind, minutes }: { token: string; needsConsent: boolean; orgName: string | null; kind: "english" | "aptitude" | "typing"; minutes: number }) {
  const router = useRouter();
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function begin() {
    setBusy(true);
    setError("");
    const res = await sendRequest(`/api/assessments/${token}/begin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ consent }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return setError(json.error || "Couldn't start. Please try again.");
    }
    router.refresh();
  }

  return (
    <div className="card space-y-4">
      {needsConsent && (
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-ink" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>I agree that {orgName || "the employer"} may receive my answers and score from this test, and that AI may be used to score them.</span>
        </label>
      )}
      <ul className="space-y-1 rounded-2xl bg-deep p-4 text-xs text-muted">
        {kind === "english" ? (
          <>
            <li>• About 8 minutes. You will read 3 sentences aloud, repeat 3 sentences you hear, and answer 2 short questions by speaking.</li>
            <li>• Use Chrome (or Edge or Safari) on a phone or laptop, in a quiet place, and allow the microphone when asked.</li>
            <li>• Once you submit, the test can&apos;t be redone.</li>
          </>
        ) : kind === "typing" ? (
          <>
            <li>• {minutes} minute{minutes === 1 ? "" : "s"}. Type the passage shown, exactly as written, as fast and accurately as you can.</li>
            <li>• Use a laptop or desktop keyboard. Copy and paste is switched off. The timer starts when you press Start and the test submits itself when time ends.</li>
            <li>• Your score is words per minute (correct words only) and accuracy. Once you submit, the test can&apos;t be redone.</li>
          </>
        ) : (
          <>
            <li>• {minutes} minutes, 15 multiple-choice questions: numbers, logic and English.</li>
            <li>• You can move between questions. The test submits itself when the time ends.</li>
            <li>• Once you submit, the test can&apos;t be redone.</li>
          </>
        )}
      </ul>
      <button className="btn-primary w-full !py-3" disabled={busy || (needsConsent && !consent)} onClick={begin}>{busy ? "Starting…" : "Start the test"}</button>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
