"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { InterviewMode } from "@/lib/config";
import { sendRequest } from "@/lib/client/send-request";

export default function StartButton({ mode }: { mode: InterviewMode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    const res = await sendRequest("/api/interview/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Couldn't start.");
      setBusy(false);
      return;
    }
    router.push(`/interview/${json.id}`);
  }

  return (
    <div>
      <button onClick={start} disabled={busy} className="btn-primary w-full">
        {busy ? "Preparing your questions…" : "Start"}
      </button>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
