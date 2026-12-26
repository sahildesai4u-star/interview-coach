import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { ORG_GST_PERCENT, ORG_PLANS, type OrgPlan } from "@/lib/config";
import { addMonth, billingState, isRecurring, type BillingFields } from "@/lib/billing";
import { planAllowance, TRIAL_DAYS } from "@/lib/orgs";

type Admin = ReturnType<typeof createAdminClient>;

export type BillingOrg = BillingFields & {
  id: string;
  name: string;
  used_interviews: number;
  used_screens: number;
  included_interviews: number;
  included_screens: number;
  overage_due_inr: number;
  /** Extra usage of the current period already billed separately (autopay add-on or paid online). */
  overage_billed_inr?: number | null;
  autopay_ref: string | null;
};

/** Extra usage (beyond the allowance) in the current period, in rupees. */
export function computeOverage(org: Pick<BillingOrg, "plan" | "used_interviews" | "used_screens" | "included_interviews" | "included_screens">) {
  const p = ORG_PLANS[org.plan as OrgPlan];
  if (!p) return 0;
  const i = Math.max(0, org.used_interviews - org.included_interviews) * p.overInterview;
  const s = Math.max(0, org.used_screens - org.included_screens) * p.overScreen;
  return i + s;
}

export async function loadBilling(admin: Admin, orgId: string) {
  const [{ data: org }, { data: bill }] = await Promise.all([
    admin.from("organizations").select("*").eq("id", orgId).maybeSingle(),
    admin.from("org_billing_admin").select("*").eq("org_id", orgId).maybeSingle(),
  ]);
  return { org: org as (BillingOrg & { status: string }) | null, bill };
}

/** Trial and pay-as-you-go have no monthly billing date: a plan chosen from them waits for its payment. */
export const startsOnPayment = (plan: string) => plan === "trial" || !isRecurring(plan);

/**
 * The plan the next payment is for: a plan chosen from trial or pay-as-you-go (it starts when paid), or a queued
 * monthly change due at the next billing date; otherwise the current plan.
 */
export function chargeTarget(org: Pick<BillingOrg, "plan" | "pending_plan" | "pending_effective" | "period_end">): { plan: OrgPlan; switching: boolean } {
  if (org.pending_plan) {
    if (startsOnPayment(org.plan)) return { plan: org.pending_plan as OrgPlan, switching: true };
    const due = org.pending_effective && new Date(org.pending_effective).getTime() <= (org.period_end ? new Date(org.period_end).getTime() + 1000 : Date.now());
    if (due) return { plan: org.pending_plan as OrgPlan, switching: true };
  }
  return { plan: org.plan as OrgPlan, switching: false };
}

/** Price for the plan this org pays next (a queued plan change counts), honouring any custom price set by a super admin. */
export function nextCharge(org: BillingOrg, bill: { price_override_inr: number | null } | null, opts: { includeCurrentOverage: boolean }) {
  const { plan, switching: dueNext } = chargeTarget(org);
  const list = ORG_PLANS[plan]?.priceInr ?? 0;
  // A custom price applies to the plan it was agreed for (the current plan); a different next plan uses list price.
  const base = !dueNext && bill?.price_override_inr != null ? bill.price_override_inr : list;
  const overage = Math.max(0, org.overage_due_inr + (opts.includeCurrentOverage ? computeOverage(org) : 0) - (org.overage_billed_inr || 0));
  const subtotal = base + overage;
  const gst = Math.round((subtotal * ORG_GST_PERCENT) / 100);
  return { plan, base, overage, subtotal, gst, total: subtotal + gst };
}

/** Why new work should be blocked for billing reasons, or null. Existing candidates and reports are never blocked. */
export async function orgBillingBlock(admin: Admin, orgId: string): Promise<string | null> {
  const { org, bill } = await loadBilling(admin, orgId);
  if (!org) return null;
  if (billingState(org, bill?.override_until) === "overdue") {
    return "Your plan payment is overdue, so new CV screens and interviews are paused. Pay from Plan & usage and everything resumes straight away.";
  }
  return null;
}

/**
 * A payment for the next month has landed (online or recorded by an admin): start the new month, apply any queued
 * plan change that is due, reset usage, and carry unpaid extra usage forward.
 * `coversOverage` is true when the payment already included the extra usage (a manual payment does; autopay can't).
 */
export async function renewOrg(admin: Admin, orgId: string, opts: { coversOverage: boolean; carryInr?: number }) {
  const { org } = await loadBilling(admin, orgId);
  if (!org) return null;
  const now = new Date();
  const boundary = org.period_end && new Date(org.period_end) > now ? new Date(org.period_end) : now;
  const applyPending = Boolean(org.pending_plan && org.pending_effective && new Date(org.pending_effective).getTime() <= boundary.getTime() + 1000);
  const plan = (applyPending ? org.pending_plan : org.plan) as OrgPlan;
  // Extra usage already billed separately (autopay add-on, or paid online) is not carried again.
  const carried = opts.carryInr != null ? Math.max(0, Math.round(opts.carryInr)) : opts.coversOverage ? 0 : Math.max(0, org.overage_due_inr + computeOverage(org) - (org.overage_billed_inr || 0));
  const update: Record<string, unknown> = {
    plan,
    period_start: now.toISOString(),
    period_end: addMonth(boundary).toISOString(),
    payment_status: "paid",
    last_paid_at: now.toISOString(),
    used_interviews: 0,
    used_screens: 0,
    used_tests: 0,
    overage_due_inr: carried,
    overage_billed_inr: 0,
    ...(applyPending ? { ...planAllowance(plan), pending_plan: null, pending_effective: null } : {}),
  };
  const { error } = await admin.from("organizations").update(update).eq("id", orgId);
  return error ? null : { plan, appliedPending: applyPending };
}

/** Starts a plan right now (trial or one-off plans moving to something else, or an admin choosing "today"). */
export async function startPlanNow(admin: Admin, orgId: string, plan: OrgPlan) {
  const now = new Date().toISOString();
  const recurring = isRecurring(plan) && plan !== "trial";
  const { error } = await admin
    .from("organizations")
    .update({
      plan,
      ...planAllowance(plan),
      used_interviews: 0,
      used_screens: 0,
      used_tests: 0,
      period_start: now,
      // A new paid month is due straight away; the employer pays and the month then runs from payment.
      period_end: plan === "trial" ? new Date(Date.now() + TRIAL_DAYS * 86400000).toISOString() : now,
      payment_status: recurring ? "due" : "paid",
      pending_plan: null,
      pending_effective: null,
    })
    .eq("id", orgId);
  return !error;
}

/**
 * Applies a queued change between monthly plans whose billing date has arrived (daily job). The employer still pays for
 * the new month by the billing date. Changes from trial or pay-as-you-go, and changes to pay-as-you-go, only ever
 * start when their payment lands (see deliverOrgPayment), so they are skipped here.
 */
export async function applyDuePlanChange(admin: Admin, org: BillingOrg) {
  if (!org.pending_plan || !org.pending_effective || new Date(org.pending_effective).getTime() > Date.now()) return false;
  if (startsOnPayment(org.plan) || startsOnPayment(org.pending_plan)) return false;
  const plan = org.pending_plan as OrgPlan;
  // Extra usage on the old plan is billed once (carried into overage_due), and usage restarts against the new allowance.
  const { error } = await admin
    .from("organizations")
    .update({ plan, ...planAllowance(plan), used_interviews: 0, used_screens: 0, used_tests: 0, pending_plan: null, pending_effective: null, overage_due_inr: Math.max(0, org.overage_due_inr + computeOverage(org) - (org.overage_billed_inr || 0)), overage_billed_inr: 0 })
    .eq("id", org.id);
  return error ? false : plan;
}

/** Starts a paid plan the moment its payment lands (moving from trial or pay-as-you-go, or buying a pay-as-you-go pack). */
export async function startPaidPlan(admin: Admin, org: BillingOrg, plan: OrgPlan, carryInr = 0) {
  const now = new Date();
  const p = ORG_PLANS[plan];
  const topUp = plan === "payg" && org.plan === "payg";
  const update: Record<string, unknown> = topUp
    ? {
        // Another pay-as-you-go pack adds to what is left, it never resets what was used.
        included_interviews: org.included_interviews + p.interviews,
        included_screens: org.included_screens + p.screens,
      }
    : {
        plan,
        ...planAllowance(plan),
        used_interviews: 0,
        used_screens: 0,
        used_tests: 0,
        period_start: now.toISOString(),
        period_end: isRecurring(plan) ? addMonth(now).toISOString() : null,
      };
  Object.assign(update, { payment_status: "paid", last_paid_at: now.toISOString(), pending_plan: null, pending_effective: null, overage_due_inr: Math.max(0, Math.round(carryInr)), overage_billed_inr: 0 });
  const { error } = await admin.from("organizations").update(update).eq("id", org.id);
  return !error;
}

/** Razorpay REST call. RAZORPAY_BASE is only overridden by tests. */
export async function razorpay<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<{ ok: boolean; status: number; data: T }> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !secret) return { ok: false, status: 503, data: { error: { description: "Payments are not set up." } } as unknown as T };
  const res = await fetch(`${process.env.RAZORPAY_BASE || "https://api.razorpay.com"}/v1${path}`, {
    method: init.method || "GET",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64") },
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  return { ok: res.ok, status: res.status, data: (await res.json().catch(() => ({}))) as T };
}

/** Stops a Razorpay autopay subscription (best effort) and turns autopay off. Used when the plan or price changes, since the amount is fixed. */
export async function dropAutopay(admin: Admin, org: { id: string; autopay_ref: string | null }) {
  if (org.autopay_ref) await razorpay(`/subscriptions/${org.autopay_ref}/cancel`, { method: "POST", body: { cancel_at_cycle_end: 0 } }).catch(() => null);
  // Any extra-usage add-on on the cancelled subscription won't be charged, so that extra is owed again.
  await admin.from("organizations").update({ autopay: false, autopay_ref: null, overage_billed_inr: 0 }).eq("id", org.id);
  await admin.from("org_bills").update({ status: "failed" }).eq("org_id", org.id).eq("status", "scheduled");
}
