import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { PACKS, PRICE_LIST, type InterviewMode, type PackId, type PriceKey } from "@/lib/config";
import { siteSettings } from "@/lib/site-settings";

export type Promo = { active: boolean; pct: number; endsAt: string | null };
export type Prices = {
  promo: Promo;
  modes: Record<InterviewMode, { price: number; full: number }>;
  packs: Record<PackId, { price: number; full: number; save: number }>;
  cvBuild: { price: number; full: number };
  atsCheck: { price: number; full: number };
  englishTest: { price: number; full: number };
  firstReport: number;
  weekPass: number;
  verified: number;
  kit: number;
};

/** Discounted price, rounded down so prices end nicely (₹99 → ₹49, ₹199 → ₹99). */
function discounted(full: number, pct: number) {
  if (!full || !pct) return full;
  return Math.max(1, Math.floor((full * (100 - pct)) / 100));
}

async function loadPromo(): Promise<Promo> {
  try {
    const { data } = await createAdminClient().from("app_settings").select("value").eq("key", "launch_offer").maybeSingle();
    const v = (data?.value || {}) as { pct?: number; ends_at?: string | null };
    const pct = Math.max(0, Math.min(90, Number(v.pct) || 0));
    const active = Boolean(pct && v.ends_at && new Date(v.ends_at).getTime() > Date.now());
    return { active, pct: active ? pct : 0, endsAt: active ? v.ends_at! : null };
  } catch {
    return { active: false, pct: 0, endsAt: null };
  }
}

/** Launch offer, cached for 5 minutes (refreshed immediately when an admin changes it). */
const cachedPromo = unstable_cache(loadPromo, ["launch-offer"], { revalidate: 300, tags: ["prices"] });

export async function getPromo(): Promise<Promo> {
  const p = await cachedPromo();
  // Re-check the end time on every request so an expired offer never shows.
  if (p.active && p.endsAt && new Date(p.endsAt).getTime() <= Date.now()) return { active: false, pct: 0, endsAt: null };
  return p;
}

/** Current prices, including any price the owner changed in the admin and any running launch offer. Use this everywhere money is shown or charged. */
export async function getPrices(): Promise<Prices> {
  const [promo, own] = await Promise.all([getPromo(), siteSettings().then((s) => s.prices)]);
  const full = (k: PriceKey) => { const n = own[k]; return Number.isInteger(n) && n >= 1 && n <= 99999 ? n : PRICE_LIST[k].start; };
  const cut = (k: PriceKey) => ({ full: full(k), price: discounted(full(k), promo.pct) });
  const modes = { text: { full: 0, price: 0 }, audio: cut("audio"), video: cut("video") } as Prices["modes"];
  const packs = Object.fromEntries(
    (Object.keys(PACKS) as PackId[]).map((id) => {
      const p = PACKS[id], { full: whole, price } = cut(id);
      // "Save" compares against buying the same number of single interviews at today's price.
      const save = modes[p.mode].price * p.count - price;
      return [id, { full: whole, price, save: Math.max(0, save) }];
    }),
  ) as Prices["packs"];
  // The last four never take part in a launch offer.
  return { promo, modes, packs, cvBuild: cut("cvBuild"), atsCheck: cut("atsCheck"), englishTest: cut("englishTest"), firstReport: full("firstReport"), weekPass: full("weekPass"), verified: full("verified"), kit: full("kit") };
}

export function formatEnds(endsAt: string | null) {
  return endsAt ? new Date(endsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "";
}
