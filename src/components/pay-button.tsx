"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fireConversion } from "@/lib/analytics";
import { sendRequest } from "@/lib/client/send-request";
import { SUPPORT_EMAIL } from "@/lib/config";

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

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

export default function PayButton({
  body,
  label,
  className = "btn-primary",
  orderUrl = "/api/payments/order",
  verifyUrl = "/api/payments/verify",
}: {
  body: { interviewId?: string; pack?: string; cvBuildId?: string; atsCheck?: boolean; englishTest?: boolean; weekPass?: boolean; certificateId?: string; testPack?: boolean; extraOnly?: boolean; typingTest?: boolean; tlKit?: boolean };
  label: string;
  className?: string;
  /** Employer plan payments use their own order and verify routes. */
  orderUrl?: string;
  verifyUrl?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pay() {
    setBusy(true);
    setError("");
    const res = await sendRequest(orderUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const order = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(order.error || "Couldn't start payment.");
      setBusy(false);
      return;
    }
    if (order.alreadyPaid) {
      router.refresh();
      return;
    }

    if (!(await loadCheckout()) || !window.Razorpay) {
      setError("Couldn't load the payment window. Check your connection.");
      setBusy(false);
      return;
    }

    const rzp = new window.Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "Proveo",
      description: order.description,
      prefill: { email: order.email },
      theme: { color: "#14213d" },
      handler: async (r: RazorpayResponse) => {
        const v = await sendRequest(verifyUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(r),
        });
        if (v.ok) {
          fireConversion("purchase", { value: Math.round((Number(order.amount) || 0) / 100), currency: order.currency || "INR", label: order.description });
          router.refresh();
        }
        else setError("Payment received but not verified yet. Please refresh in a minute.");
        setBusy(false);
      },
      modal: { ondismiss: () => setBusy(false) },
    });
    // Razorpay's own window says why. This stays on the page after it is closed, so nobody is left without a next step.
    rzp.on("payment.failed", () => setError(`The payment didn't go through. Please try again${SUPPORT_EMAIL ? `, or write to ${SUPPORT_EMAIL} and we'll sort it out` : ""}.`));
    rzp.open();
  }

  return (
    <div>
      <button onClick={pay} disabled={busy} className={className}>
        {busy ? "Opening payment…" : label}
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
