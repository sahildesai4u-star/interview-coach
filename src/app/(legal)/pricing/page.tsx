import Link from "next/link";
import { APP_NAME, MODES, PACKS } from "@/lib/config";

export const metadata = { title: `Pricing — ${APP_NAME}` };

export default function Pricing() {
  return (
    <>
      <h1>Pricing</h1>
      <p>Simple, one-time prices in Indian Rupees (inclusive of applicable taxes). No subscriptions, no auto-renewal.</p>

      <h2>Per interview</h2>
      <table className="w-full text-left">
        <thead className="text-xs text-muted">
          <tr><th className="py-2">Interview</th><th className="py-2">Price</th><th className="py-2">What you get</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {Object.values(MODES).map((m) => (
            <tr key={m.label}>
              <td className="py-2 pr-3 font-medium">{m.label}</td>
              <td className="py-2 pr-3 font-semibold">{m.priceInr ? `₹${m.priceInr}` : "Free"}</td>
              <td className="py-2 text-xs">{m.features.join(" · ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted">
        Audio and video: take the interview first and see your overall score free. Pay only to unlock the full report.
        Free chat interviews are limited to 3 per day.
      </p>

      <h2>Packs (save more)</h2>
      <ul>
        {Object.values(PACKS).map((p) => (
          <li key={p.label}><b>{p.label}</b> — ₹{p.priceInr} (save ₹{p.saveInr}). Credits never expire and unlock reports automatically.</li>
        ))}
      </ul>

      <h2>Payment methods</h2>
      <p>UPI, debit and credit cards, net banking and wallets — processed securely by Razorpay.</p>

      <p>
        See our <Link href="/refund" className="text-brand underline">refund policy</Link> and{" "}
        <Link href="/terms" className="text-brand underline">terms</Link>.
      </p>
    </>
  );
}
