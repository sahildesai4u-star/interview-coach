"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";
import { SUPPORT_EMAIL } from "@/lib/config";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, done: () => void) => void };
  }
}

function loadCheckout(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function AutopayButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    const res = await sendRequest("/api/employers/billing/autopay", { method: "POST" });
    const sub = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(sub.error || "Couldn't start autopay.");
      return setBusy(false);
    }
    if (!(await loadCheckout()) || !window.Razorpay) {
      setError("Couldn't load the payment window. Check your connection.");
      return setBusy(false);
    }
    const rzp = new window.Razorpay({
      key: sub.keyId,
      subscription_id: sub.subscriptionId,
      name: "Proveo",
      description: sub.description,
      prefill: { email: sub.email },
      theme: { color: "#14213d" },
      handler: async (r: Record<string, string>) => {
        const v = await sendRequest("/api/employers/billing/autopay/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(r) });
        if (v.ok) router.refresh();
        else setError("Approved, but we couldn't confirm it yet. Please refresh in a minute.");
        setBusy(false);
      },
      modal: { ondismiss: () => setBusy(false) },
    });
    rzp.on("payment.failed", () => setError(`Autopay wasn't set up. Please try again${SUPPORT_EMAIL ? `, or write to ${SUPPORT_EMAIL} and we'll sort it out` : ""}.`));
    rzp.open();
  }

  return (
    <div>
      <button className="btn-ghost" onClick={start} disabled={busy}>{busy ? "Opening…" : "Set up autopay"}</button>
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
