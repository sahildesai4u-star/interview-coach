"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

// Starts a free typing test of 1, 3 or 5 minutes.
export default function StartTyping() {
  const router = useRouter();
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");

  async function start(minutes: number) {
    setBusy(minutes);
    setError("");
    const res = await sendRequest("/api/assessments/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "typing", minutes }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(0);
      return setError(json.error || "Couldn't start. Please try again.");
    }
    router.push(`/test/${json.token}`);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {[1, 3, 5].map((m) => (
          <button key={m} className={m === 1 ? "btn-primary" : "btn-ghost"} disabled={busy > 0} onClick={() => start(m)}>
            {busy === m ? "Starting…" : `${m}-minute test`}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
