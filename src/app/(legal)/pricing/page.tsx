import Link from "next/link";
import { APP_NAME, ATS_FREE_PER_MONTH, MODES, PACKS, type InterviewMode, type PackId } from "@/lib/config";
import { getPrices, formatEnds } from "@/lib/pricing";
import { Price } from "@/components/price";

export const metadata = { title: `Pricing — ${APP_NAME}` };

export default async function Pricing() {
  const prices = await getPrices();
  return (
    <>
      <h1>Pricing</h1>
      {prices.promo.active && (
        <p className="rounded-xl bg-brand/10 p-3 font-semibold text-brand">Launch offer: {prices.promo.pct}% off all paid interviews and packs until {formatEnds(prices.promo.endsAt)}. Prices below already include it.</p>
      )}
      <p>Simple, one-time prices in Indian Rupees (inclusive of applicable taxes). No subscriptions, no auto-renewal.</p>

      <h2>Per interview</h2>
      <table className="w-full text-left">
        <thead className="text-xs text-muted">
          <tr><th className="py-2">Interview</th><th className="py-2">Price</th><th className="py-2">What you get</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {(Object.keys(MODES) as InterviewMode[]).map((k) => { const m = MODES[k]; return (
            <tr key={m.label}>
              <td className="py-2 pr-3 font-medium">{m.label}</td>
              <td className="py-2 pr-3 font-semibold"><Price price={prices.modes[k].price} full={m.priceInr} /></td>
              <td className="py-2 text-xs">{m.features.join(" · ")}</td>
            </tr>
          ); })}
        </tbody>
      </table>
      <p className="text-xs text-muted">
        Audio and video: take the interview first and see your overall score free. Pay only to unlock the full report.
        Free chat interviews are limited to 3 per day.
      </p>

      <h2>CV Studio</h2>
      <ul>
        <li><b>ATS score</b> — {ATS_FREE_PER_MONTH} free check a month. Each extra check is <Price price={prices.atsCheck.price} full={prices.atsCheck.full} />.</li>
        <li><b>ATS-friendly CV rewrite</b> — <Price price={prices.cvBuild.price} full={prices.cvBuild.full} /> per CV, downloadable as Word and PDF. You see the new score and a preview before paying.</li>
      </ul>

      <h2>Spoken English test</h2>
      <ul>
        <li><b>First test</b> — free, one per account.</li>
        <li><b>Each further attempt</b> — <Price price={prices.englishTest.price} full={prices.englishTest.full} />. Tests an employer sends you are always free for you.</li>
      </ul>

      <h2>Packs (save more)</h2>
      <ul>
        {(Object.keys(PACKS) as PackId[]).map((id) => (
          <li key={id}><b>{PACKS[id].label}</b> — ₹{prices.packs[id].price} (save ₹{prices.packs[id].save}). Credits never expire and unlock reports automatically.</li>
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
