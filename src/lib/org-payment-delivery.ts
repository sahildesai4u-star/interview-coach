import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { renewOrg } from "@/lib/org-billing";
import { planAllowance } from "@/lib/orgs";
import { logAdminAction } from "@/lib/admin";
import { TEST_PACK } from "@/lib/config";

type Admin = ReturnType<typeof createAdminClient>;

/**
 * Marks an employer order paid and delivers it, exactly once (only a row still "created" is updated).
 * Used by the checkout's own verification and by the Razorpay webhook as a backup.
 */
export async function deliverOrgPayment(admin: Admin, opts: { orderId: string; paymentId: string; orgId?: string; source: "checkout" | "webhook" }) {
  let q = admin.from("org_payments").update({ status: "paid", provider_payment_id: opts.paymentId }).eq("provider_order_id", opts.orderId).eq("status", "created");
  if (opts.orgId) q = q.eq("org_id", opts.orgId);
  const { data: payment } = await q.select("*").maybeSingle();
  if (!payment) return false;

  const { data: org } = await admin.from("organizations").select("id, plan, included_tests").eq("id", payment.org_id).maybeSingle();
  if (!org) return false;
  if (payment.plan === "test_pack") {
    await admin.from("organizations").update({ included_tests: (org.included_tests || 0) + TEST_PACK.tests }).eq("id", org.id);
  } else if (payment.plan === "payg" && org.plan === "payg") {
    const now = new Date().toISOString();
    await admin.from("organizations").update({ ...planAllowance("payg"), used_interviews: 0, used_screens: 0, used_tests: 0, period_start: now, payment_status: "paid", last_paid_at: now }).eq("id", org.id);
  } else {
    await renewOrg(admin, org.id, { coversOverage: true });
  }
  await logAdminAction(admin, { adminId: null, action: "org_payment", details: { org_id: org.id, plan: payment.plan, amount_inr: payment.amount_inr, gst_inr: payment.gst_inr, payment_id: opts.paymentId, via: opts.source } });
  return true;
}
