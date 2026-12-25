"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

export default function AcceptInvite({ token, videoMode, orgName }: { token: string; videoMode: boolean; orgName: string }) {
  const router = useRouter();
  const [consent, setConsent] = useState(false);
  const [noCamera, setNoCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    const res = await sendRequest(`/api/invite/${token}/accept`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ consent, noCamera }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return setError(json.error || "Couldn't start. Please try again.");
    }
    router.push(`/interview/${json.id}`);
  }

  return (
    <div className="card space-y-4">
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-ink" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I have read the notice above and agree that {orgName} may use AI to review my CV and my interview answers for this role.</span>
      </label>
      {videoMode && (
        <label className="flex items-start gap-3 text-sm text-muted">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-ink" checked={noCamera} onChange={(e) => setNoCamera(e.target.checked)} />
          <span>I don&apos;t have a working camera. Let me answer with my microphone only (this doesn&apos;t affect your scores).</span>
        </label>
      )}
      <ul className="space-y-1 rounded-2xl bg-deep p-4 text-xs text-muted">
        <li>• Find a quiet place and use Chrome, Edge or Safari. A phone or a laptop both work.</li>
        <li>• Each question is read aloud. Tap Start answering, speak, then tap Done.</li>
        <li>• Once you save an answer you can&apos;t change it, just like a real interview.</li>
        <li>• You can pause between questions and come back with the same link.</li>
      </ul>
      <button className="btn-primary w-full !py-3" disabled={!consent || busy} onClick={start}>
        {busy ? "Preparing your questions…" : "I agree, start my interview"}
      </button>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
