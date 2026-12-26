import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPrices } from "@/lib/pricing";

/** True when this account has never completed a payment, so its first report gets the ₹19 price. */
export async function isFirstPurchase(userId: string) {
  const { count } = await createAdminClient().from("payments").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "paid");
  return (count || 0) === 0;
}

/**
 * What unlocking this report costs right now for this user. The ₹19 first-report price applies to one report only:
 * if an unpaid ₹19 order already exists for a different report, this one is at full price.
 */
export async function unlockPrice(userId: string, listPrice: number, interviewId?: string) {
  if (!listPrice) return 0;
  if (!(await isFirstPurchase(userId))) return listPrice;
  const first = Math.min((await getPrices()).firstReport, listPrice);
  let q = createAdminClient().from("payments").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("purpose", "unlock").eq("amount_inr", first).eq("status", "created");
  if (interviewId) q = q.neq("interview_id", interviewId);
  const { count } = await q;
  return (count || 0) > 0 ? listPrice : first;
}
