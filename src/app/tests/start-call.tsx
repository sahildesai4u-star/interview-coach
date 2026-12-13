"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Starts a free practice customer call test, in English or Hinglish.
export default function StartCall() {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function start(lang: "english" | "hinglish") {
    setBusy(lang);
    setError("");
    const res = await fetch("/api/assessments/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "call", lang }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy("");
      return setError(json.error || "Couldn't start. Please try again.");
    }
    router.push(`/test/${json.token}`);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={Boolean(busy)} onClick={() => start("english")}>{busy === "english" ? "Starting…" : "Practise in English"}</button>
        <button className="btn-ghost" disabled={Boolean(busy)} onClick={() => start("hinglish")}>{busy === "hinglish" ? "Starting…" : "Practise in Hinglish"}</button>
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
