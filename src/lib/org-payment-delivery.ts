import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { chargeTarget, loadBilling, nextCharge, renewOrg, startPaidPlan, startsOnPayment } from "@/lib/org-billing";
import { logAdminAction } from "@/lib/admin";
import { raiseOrgTicket } from "@/lib/org-tickets";
import { TEST_PACK, type OrgPlan } from "@/lib/config";

type Admin = ReturnType<typeof createAdminClient>;

/**
 * Marks an employer order paid and delivers exactly what that order was for, exactly once (only a row still "created"
 * is updated). Used by the checkout's own verification and by the Razorpay webhook as a backup.
 *
 * Safety rules:
 *  - The plan delivered is the plan recorded on the order, and only if it is still the plan the workspace is paying for
 *    (an old order for a cheaper plan can never start or renew a dearer one). A mismatch is held for the team to sort out.
 *  - If the order paid less than what is owed now (for example usage grew after the order was made), the difference is
 *    carried forward as unpaid extra usage instead of being written off.
 */
export async function deliverOrgPayment(admin: Admin, opts: { orderId: string; paymentId: string; orgId?: string; source: "checkout" | "webhook" }) {
  let q = admin.from("org_payments").update({ status: "paid", provider_payment_id: opts.paymentId }).eq("provider_order_id", opts.orderId).eq("status", "created");
  if (opts.orgId) q = q.eq("org_id", opts.orgId);
  const { data: payment, error: payError } = await q.select("*").maybeSingle();
  if (payError) throw new Error(`Recording the payment failed: ${payError.message}`); // the caller must not report success
  if (!payment) return false;

  const { org, bill } = await loadBilling(admin, payment.org_id);
  if (!org) return false;
  const log = (action: string, extra: Record<string, unknown> = {}) =>
    logAdminAction(admin, { adminId: null, action, details: { org_id: org.id, plan: payment.plan, amount_inr: payment.amount_inr, gst_inr: payment.gst_inr, payment_id: opts.paymentId, via: opts.source, ...extra } });

  const hold = async (reason: string) => {
    await log("org_payment_held", { reason, org_plan: org.plan, pending_plan: org.pending_plan });
    await raiseOrgTicket(admin, {
      userId: payment.user_id,
      email: null,
      orgId: org.id,
      kind: "plan_change",
      subject: `Payment needs review: ${org.name}`,
      message: `A payment of ₹${payment.amount_inr} (+ GST ₹${payment.gst_inr || 0}) for "${payment.plan}" was received but not applied automatically: ${reason}. Apply it by hand from the workspace page, or refund it. Razorpay payment ${opts.paymentId}.`,
      payload: { payment_id: opts.paymentId, order_id: opts.orderId, plan: payment.plan, reason },
    }).catch(() => null);
    return false;
  };

  if (payment.plan === "test_pack") {
    if (org.plan !== "trial" && org.plan !== "tests") return hold("test packs only apply to the trial and Tests plans");
    const { error } = await admin.rpc("add_org_tests", { p_org: org.id, p_n: TEST_PACK.tests });
    if (error) return hold("couldn't add the tests");
    await log("org_payment");
    return true;
  }

  if (payment.plan === "overage") {
    // Extra usage paid on its own: counts as billed for this period, so renewal doesn't charge it again.
    const { error } = await admin.from("organizations").update({ overage_billed_inr: (org.overage_billed_inr || 0) + Number(payment.amount_inr || 0) }).eq("id", org.id);
    if (error) return hold("couldn't record the extra-usage payment");
    if (org.period_end) await admin.from("org_bills").update({ status: "scheduled" }).eq("org_id", org.id).eq("period_end", org.period_end).eq("status", "pay_extra");
    await log("org_payment");
    return true;
  }

  const target = chargeTarget(org);
  if (payment.plan !== target.plan) return hold(`the order was for ${payment.plan} but the workspace now pays for ${target.plan}`);

  // What is owed right now for this plan; anything the order did not cover stays owed.
  const owedNow = nextCharge(org, bill, { includeCurrentOverage: true }).subtotal;
  const shortfall = Math.max(0, owedNow - Number(payment.amount_inr || 0));

  let ok: boolean;
  if (payment.plan === "payg" || startsOnPayment(org.plan)) {
    ok = await startPaidPlan(admin, org, payment.plan as OrgPlan, shortfall);
  } else {
    ok = Boolean(await renewOrg(admin, org.id, { coversOverage: true, carryInr: shortfall }));
  }
  if (!ok) return hold("the workspace update failed");
  await log("org_payment", shortfall ? { carried_inr: shortfall } : {});
  return true;
}
