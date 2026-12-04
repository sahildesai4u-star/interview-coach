import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { applyDuePlanChange, computeOverage, type BillingOrg } from "@/lib/org-billing";
import { isRecurring } from "@/lib/billing";
import { closeEndedRoles } from "@/lib/role-retention";
import { issueUpcomingBills } from "@/lib/org-bills";

export const maxDuration = 60;

// Daily job (see vercel.json). Protected by the same secret Vercel sends to cron routes.
//  1. Apply queued plan changes whose date has arrived.
//  2. Mark monthly plans "due" five days before the billing date (one day after for autopay, giving the charge time to land).
//  3. Close workspaces whose cancellation date has passed.
//  4. Close job postings whose end date has passed and delete their CVs.
//  5. Issue autopay bills 10 days before renewal (extra usage added to the autopay charge).
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  const admin = createAdminClient();
  const now = Date.now();
  const { data: orgs } = await admin.from("organizations").select("*").neq("status", "pending");
  const out = { planChanges: 0, markedDue: 0, closed: 0 };

  for (const o of (orgs || []) as (BillingOrg & { status: string })[]) {
    if (o.pending_plan && o.pending_effective && new Date(o.pending_effective).getTime() <= now) {
      const applied = await applyDuePlanChange(admin, o);
      if (applied) {
        out.planChanges += 1;
        o.plan = applied; // later checks in this loop use the new plan
      }
    }
    if (o.cancel_at && o.status === "active" && new Date(o.cancel_at).getTime() <= now) {
      await admin.from("organizations").update({ status: "suspended" }).eq("id", o.id);
      out.closed += 1;
      continue;
    }
    if (isRecurring(o.plan) && o.plan !== "trial" && o.status === "active" && o.payment_status === "paid" && o.period_end) {
      const lead = o.autopay ? -1 : 5;
      if (new Date(o.period_end).getTime() - lead * 86400000 <= now) {
        await admin.from("organizations").update({ payment_status: "due" }).eq("id", o.id);
        out.markedDue += 1;
      }
    }
    void computeOverage;
  }
  // 4. Close job postings whose end date has passed and delete their candidates' CVs.
  const postingsClosed = await closeEndedRoles(admin);
  // 5. Autopay: issue the bill (plan + extra usage so far) 10 days before each renewal.
  const billsIssued = await issueUpcomingBills(admin);
  return NextResponse.json({ ok: true, ...out, postingsClosed, billsIssued });
}
