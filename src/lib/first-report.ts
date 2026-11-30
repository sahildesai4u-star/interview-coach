import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { FIRST_REPORT_PRICE } from "@/lib/config";

/** True when this account has never completed a payment, so its first report gets the ₹19 price. */
export async function isFirstPurchase(userId: string) {
  const { count } = await createAdminClient().from("payments").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "paid");
  return (count || 0) === 0;
}

/** What unlocking this report costs right now for this user. */
export async function unlockPrice(userId: string, listPrice: number) {
  if (!listPrice) return 0;
  return (await isFirstPurchase(userId)) ? Math.min(FIRST_REPORT_PRICE, listPrice) : listPrice;
}
