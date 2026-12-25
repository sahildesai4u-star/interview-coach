"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

export default function SwitchToggle({ id, on, label, hint, disabled }: { id: string; on: boolean; label: string; hint: string; disabled: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(on);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function flip() {
    setBusy(true);
    setError("");
    const res = await sendRequest("/api/admin/switches", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, on: !value }) });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error || "Failed.");
    setValue(!value);
    router.refresh();
  }
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-xs text-muted">{hint}</p>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
      <button
        role="switch"
        aria-checked={value}
        aria-label={label}
        disabled={disabled || busy}
        onClick={flip}
        className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ${value ? "bg-brand-dark" : "bg-line"}`}
      >
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${value ? "left-6" : "left-1"}`} />
      </button>
    </div>
  );
}
