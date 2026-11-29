/* Employer billing helpers shared by server pages and API routes (no server-only imports, safe in client code too). */
import { BILLING_GRACE_DAYS, ORG_PLANS, type OrgPlan } from "@/lib/config";

export type BillingFields = {
  plan: string;
  status: string;
  period_end: string | null;
  cancel_at: string | null;
  autopay: boolean;
  pending_plan: string | null;
  pending_effective: string | null;
  payment_status: string;
  last_paid_at: string | null;
};

export const fmtDate = (d: string | Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const daysUntil = (d: string | null | undefined) => (d ? Math.ceil((new Date(d).getTime() - Date.now()) / 86400000) : null);

/** Does this plan renew every month (and so needs payment on the billing date)? */
export const isRecurring = (plan: string) => ORG_PLANS[plan as OrgPlan]?.period === "month";

/**
 * What state is the workspace's billing in right now?
 * - "ok": paid up (or not a paid monthly plan)
 * - "due": billing date is within 5 days or just passed, inside the grace period
 * - "overdue": past the grace period with no payment and no override
 * - "overridden": a super admin has waived the block until a date
 */
export function billingState(org: BillingFields, overrideUntil?: string | null): "ok" | "due" | "overdue" | "overridden" {
  if (!isRecurring(org.plan) || org.plan === "trial") return "ok";
  if (overrideUntil && new Date(overrideUntil).getTime() > Date.now()) return "overridden";
  if (org.payment_status === "waived") return "ok";
  if (!org.period_end) return "ok";
  const end = new Date(org.period_end).getTime();
  const now = Date.now();
  if (now > end + BILLING_GRACE_DAYS * 86400000 && org.payment_status !== "paid") return "overdue";
  if (now > end - 5 * 86400000 && org.payment_status !== "paid") return "due";
  return "ok";
}

/** Adds one calendar month, keeping the day of the month where possible. */
export function addMonth(d: Date) {
  const x = new Date(d);
  const day = x.getUTCDate();
  x.setUTCDate(1);
  x.setUTCMonth(x.getUTCMonth() + 1);
  const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  x.setUTCDate(Math.min(day, last));
  return x;
}
