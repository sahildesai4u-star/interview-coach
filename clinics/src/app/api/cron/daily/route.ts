import { change, everyone, remind, sweepInterest } from "@/lib/clinics";
import { sweep } from "@/lib/requests";
import { reconcile } from "@/lib/pay";
import { same } from "@/lib/session";
export const maxDuration = 300;
// Once a day: reminders, and a check with Razorpay in case one of its messages was lost.
// Pausing doesn't depend on this job, since each page works out for itself whether the plan is on.
export async function GET(req: Request) {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret || !same(req.headers.get("authorization") || "", `Bearer ${secret}`)) return new Response("Not found", { status: 404 });
  let n = 0;
  for (const c of await everyone()) {
    try { await reconcile(c); await remind((await change(c.id, () => null)) ?? c); n++; } catch (e) { console.error("Daily job", (e as Error).message); }
  }
  await sweepInterest().catch((e) => console.error("Daily job", (e as Error).message));
  await sweep().catch((e) => console.error("Daily job", (e as Error).message));
  return Response.json({ ok: true, clinics: n });
}
