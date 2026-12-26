"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

export default function StartEnglish({ label }: { label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    const res = await sendRequest("/api/assessments/start", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      setError(json.error || "Couldn't start. Please try again.");
      if (res.status === 402) router.refresh();
      return;
    }
    router.push(`/test/${json.token}`);
  }

  return (
    <div className="space-y-2">
      <button className="btn-primary" disabled={busy} onClick={start}>{busy ? "Starting…" : label}</button>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
