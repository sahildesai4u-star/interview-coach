import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteSettings } from "@/lib/site-settings";
import { all, sum } from "@/lib/admin/all";
import { dayKey, dayStart } from "@/lib/admin/ist";

export const USD_INR = Number(process.env.USD_INR || 93);
/** Millionths of a dollar, in rupees. */
export const rupees = (micro: number) => (micro / 1e6) * USD_INR;

/** What the AI has cost since the first of the month, India time. Added up again every five minutes. */
const monthSoFar = unstable_cache(async (month: string) => sum(await all<{ micro: number }>(() => createAdminClient().from("ai_usage").select("micro").gte("created_at", new Date(dayStart(`${month}-01`)).toISOString()).order("id"), 200_000), (x) => Number(x.micro)), ["ai-month"], { revalidate: 300 });

/** True when the owner's monthly AI budget is used up and they chose to pause the free things then. Paid things never stop. */
export async function freePaused(): Promise<boolean> {
  try {
    const b = (await siteSettings()).ai_budget;
    return Boolean(b.stopFree && b.monthInr) && rupees(await monthSoFar(dayKey(Date.now()).slice(0, 7))) >= b.monthInr;
  } catch { return false; }
}
