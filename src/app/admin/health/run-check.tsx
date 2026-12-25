"use client";

import { useState } from "react";
import { sendRequest } from "@/lib/client/send-request";

type Step = { name: string; ok: boolean; ms: number; out: unknown };

export default function RunCheck() {
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<{ steps: Step[]; draw: { total: number; areasCovered: number; questions: string[] } | null } | null>(null);
  const [error, setError] = useState("");
  async function run() {
    setBusy(true);
    setError("");
    setData(null);
    const res = await sendRequest("/api/admin/health", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "The check couldn't run.");
    setData(json);
  }
  return (
    <div className="space-y-4">
      <button className="btn-primary" disabled={busy} onClick={run}>{busy ? "Running… (about 1 minute)" : "Run AI health check"}</button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {data && (
        <div className="space-y-3">
          {data.steps.map((s) => (
            <details key={s.name} className="rounded-2xl border border-line bg-deep p-4">
              <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                <span><span className={s.ok ? "text-emerald-700" : "text-red-600"}>{s.ok ? "✓" : "✕"}</span> {s.name}</span>
                <span className="text-xs text-muted">{(s.ms / 1000).toFixed(1)}s</span>
              </summary>
              <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap text-xs text-muted">{JSON.stringify(s.out, null, 2)}</pre>
            </details>
          ))}
          {data.draw && (
            <div className="rounded-2xl border border-line bg-deep p-4 text-sm">
              <p className="font-semibold">Sample candidate draw: {data.draw.total} questions, {data.draw.areasCovered} areas covered (including intro and CV follow-ups)</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-muted">{data.draw.questions.map((q) => <li key={q}>{q}</li>)}</ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
