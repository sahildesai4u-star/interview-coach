import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { getPrices, formatEnds } from "@/lib/pricing";
import { MODES, PACKS, type InterviewMode, type PackId } from "@/lib/config";
import OfferForm from "./offer-form";

export default async function AdminSettings() {
  if (!(await requireAdmin())) notFound();
  const prices = await getPrices();

  return (
    <div className="space-y-5">
      <div className="card space-y-4">
        <div>
          <h2 className="font-semibold">Launch offer</h2>
          <p className="text-sm text-muted">
            A discount on all paid interviews and packs for a set number of days. A banner shows on the home page and dashboard, and it switches off by itself when the time is up.
          </p>
        </div>
        <p className={`rounded-xl p-3 text-sm font-semibold ${prices.promo.active ? "bg-emerald-50 text-emerald-700" : "bg-paper text-muted"}`}>
          {prices.promo.active ? `ON — ${prices.promo.pct}% off until ${formatEnds(prices.promo.endsAt)} (11:59 pm IST)` : "OFF — normal prices"}
        </p>
        <OfferForm active={prices.promo.active} />
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold">Prices customers see right now</h2>
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          {(Object.keys(MODES) as InterviewMode[]).filter((m) => MODES[m].priceInr > 0).map((m) => (
            <p key={m}>{MODES[m].label}: <b>₹{prices.modes[m].price}</b>{prices.modes[m].price < prices.modes[m].full && <span className="text-muted"> (normally ₹{prices.modes[m].full})</span>}</p>
          ))}
          {(Object.keys(PACKS) as PackId[]).map((id) => (
            <p key={id}>{PACKS[id].label}: <b>₹{prices.packs[id].price}</b>{prices.packs[id].price < prices.packs[id].full && <span className="text-muted"> (normally ₹{prices.packs[id].full})</span>}</p>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">An interview keeps the price it was started at, even if the offer ends before the customer pays.</p>
      </div>
    </div>
  );
}
