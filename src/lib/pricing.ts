import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { ATS_CHECK_PRICE, CV_BUILD_PRICE, ENGLISH_TEST_PRICE, MODES, PACKS, type InterviewMode, type PackId } from "@/lib/config";

export type Promo = { active: boolean; pct: number; endsAt: string | null };
export type Prices = {
  promo: Promo;
  modes: Record<InterviewMode, { price: number; full: number }>;
  packs: Record<PackId, { price: number; full: number; save: number }>;
  cvBuild: { price: number; full: number };
  atsCheck: { price: number; full: number };
  englishTest: { price: number; full: number };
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

/** Current prices, including any running launch offer. Use this everywhere money is shown or charged. */
export async function getPrices(): Promise<Prices> {
  const promo = await getPromo();
  const modes = Object.fromEntries(
    (Object.keys(MODES) as InterviewMode[]).map((m) => [m, { full: MODES[m].priceInr, price: discounted(MODES[m].priceInr, promo.pct) }]),
  ) as Prices["modes"];
  const packs = Object.fromEntries(
    (Object.keys(PACKS) as PackId[]).map((id) => {
      const p = PACKS[id];
      const price = discounted(p.priceInr, promo.pct);
      // "Save" compares against buying the same number of single interviews at today's price.
      const save = modes[p.mode].price * p.count - price;
      return [id, { full: p.priceInr, price, save: Math.max(0, save) }];
    }),
  ) as Prices["packs"];
  return { promo, modes, packs, cvBuild: { full: CV_BUILD_PRICE, price: discounted(CV_BUILD_PRICE, promo.pct) }, atsCheck: { full: ATS_CHECK_PRICE, price: discounted(ATS_CHECK_PRICE, promo.pct) }, englishTest: { full: ENGLISH_TEST_PRICE, price: discounted(ENGLISH_TEST_PRICE, promo.pct) } };
}

export function formatEnds(endsAt: string | null) {
  return endsAt ? new Date(endsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "";
}
