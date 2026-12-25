"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

export default function OfferForm({ active }: { active: boolean }) {
  const router = useRouter();
  const [pct, setPct] = useState(50);
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(action: "start" | "stop") {
    setBusy(true);
    setError("");
    const res = await sendRequest("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, pct, days }),
    });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error || "Failed.");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        <label className="label" htmlFor="o-pct">Discount %</label>
        <input id="o-pct" type="number" min={5} max={90} className="input !w-24" value={pct} onChange={(e) => setPct(Number(e.target.value))} />
      </div>
      <div>
        <label className="label" htmlFor="o-days">For how many days</label>
        <input id="o-days" type="number" min={1} max={90} className="input !w-24" value={days} onChange={(e) => setDays(Number(e.target.value))} />
      </div>
      <button disabled={busy} className="btn-primary" onClick={() => send("start")}>{active ? "Restart offer" : "Start offer"}</button>
      {active && <button disabled={busy} className="btn-ghost !text-red-600" onClick={() => send("stop")}>End offer now</button>}
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </div>
  );
}
