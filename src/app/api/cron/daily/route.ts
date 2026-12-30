import { change, clock, everyone, extendTrial, load, remind, sweepInterest } from "@/lib/clinics";
import { access, autopayOn } from "@/lib/billing";
import { DAY } from "@/lib/config";
import type { Clinic } from "@/lib/types";
import { sweepBrakes } from "@/lib/brake";
import { daily } from "@/lib/domains";
import { sweep } from "@/lib/requests";
import { modeFor, reconcile } from "@/lib/pay";
import { same } from "@/lib/session";
export const maxDuration = 300;
/** While nobody can pay yet, no site may pause for not paying: a week is added whenever the free days run low, before any reminder about them. */
async function keepFree(c: Clinic) {
  if (modeFor(c.id) !== "off" || c.held || !c.trialEndsAt || autopayOn(c.bill) || !["trial", "paused"].includes(access(c, clock(c)).why) || c.trialEndsAt - clock(c) > 6 * DAY) return;
  await extendTrial(c.id, 7, "Payments aren't open yet");
}
// Once a day: reminders, and a check with Razorpay in case one of its messages was lost.
// Pausing doesn't depend on this job, since each page works out for itself whether the plan is on.
export async function GET(req: Request) {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret || !same(req.headers.get("authorization") || "", `Bearer ${secret}`)) return new Response("Not found", { status: 404 });
  let n = 0;
  for (const c of await everyone()) {
    try { await reconcile(c); await keepFree(c); await remind((await change(c.id, () => null)) ?? c); await daily((await load(c.id)) ?? c); n++; } catch (e) { console.error("Daily job", (e as Error).message); }
  }
  await sweepInterest().catch((e) => console.error("Daily job", (e as Error).message));
  await sweepBrakes().catch((e) => console.error("Daily job", (e as Error).message));
  await sweep().catch((e) => console.error("Daily job", (e as Error).message));
  return Response.json({ ok: true, clinics: n });
}
