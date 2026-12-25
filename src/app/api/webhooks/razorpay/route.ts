import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { renewOrg } from "@/lib/org-billing";
import { ORG_GST_PERCENT } from "@/lib/config";
import { logAdminAction } from "@/lib/admin";
import { fulfilOrFlag } from "@/lib/payments";
import { deliverOrgPayment } from "@/lib/org-payment-delivery";

// Razorpay -> us. Set up in the Razorpay dashboard (Webhooks) with RAZORPAY_WEBHOOK_SECRET, events:
// order.paid, subscription.charged, subscription.halted, subscription.cancelled, subscription.completed.
// order.paid is the backup for one-off purchases: if the buyer's browser closes after paying but before
// our checkout verification runs, the purchase is still delivered (once) from here.
// Each charge is applied once: the Razorpay payment id is stored as a unique key.
export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook is not set up." }, { status: 503 });
  const raw = await request.text();
  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const sig = request.headers.get("x-razorpay-signature") || "";
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
    return NextResponse.json({ error: "Bad signature." }, { status: 400 });
  }
  const event = JSON.parse(raw) as { event?: string; payload?: { subscription?: { entity?: { id?: string } }; payment?: { entity?: { id?: string; amount?: number; order_id?: string } }; order?: { entity?: { id?: string; amount_paid?: number } } } };

  if (event.event === "order.paid") {
    const orderId = event.payload?.order?.entity?.id || event.payload?.payment?.entity?.order_id;
    const paymentId = event.payload?.payment?.entity?.id;
    if (!orderId || !paymentId) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { data: payment, error } = await admin
      .from("payments")
      .update({ status: "paid", provider_payment_id: paymentId })
      .eq("provider_order_id", orderId)
      .eq("status", "created")
      .select("*")
      .maybeSingle();
    // An error here must not look like success: Razorpay sends the message again when we answer with a failure.
    if (error) {
      console.error("Webhook: recording the payment failed", error.message);
      return NextResponse.json({ error: "Try again." }, { status: 500 });
    }
    if (payment) {
      await fulfilOrFlag(admin, payment);
    } else {
      try {
        await deliverOrgPayment(admin, { orderId, paymentId, source: "webhook" });
      } catch (e) {
        console.error("Webhook: employer payment failed", (e as Error).message);
        return NextResponse.json({ error: "Try again." }, { status: 500 });
      }
    }
    return NextResponse.json({ ok: true });
  }

  const subId = event.payload?.subscription?.entity?.id;
  if (!subId) return NextResponse.json({ ok: true });
  const admin = createAdminClient();
  const { data: org, error: orgError } = await admin.from("organizations").select("id, plan, status, autopay_ref, period_end").eq("autopay_ref", subId).maybeSingle();
  if (orgError) return NextResponse.json({ error: "Try again." }, { status: 500 });
  if (!org) return NextResponse.json({ ok: true }); // not ours (or autopay since removed)

  if (event.event === "subscription.charged") {
    const pay = event.payload?.payment?.entity;
    if (!pay?.id) return NextResponse.json({ ok: true });
    const total = Math.round((pay.amount || 0) / 100);
    // Store the price and GST separately, as one-off payments do.
    const base = Math.round(total / (1 + ORG_GST_PERCENT / 100));
    const { error } = await admin.from("org_payments").insert({ org_id: org.id, plan: org.plan, amount_inr: base, gst_inr: total - base, provider_order_id: `sub_${pay.id}`, provider_payment_id: pay.id, status: "paid" });
    if (error?.code === "23505") return NextResponse.json({ ok: true }); // already processed: Razorpay retries webhooks
    if (error) {
      console.error("Webhook: recording the autopay charge failed", error.message);
      return NextResponse.json({ error: "Try again." }, { status: 500 });
    }
    if (org.status !== "active") {
      // A late charge on a closed or suspended workspace is recorded, not used to reopen it.
      await logAdminAction(admin, { adminId: null, action: "org_autopay_charge_inactive", details: { org_id: org.id, payment_id: pay.id, amount_inr: total } });
      return NextResponse.json({ ok: true });
    }
    await renewOrg(admin, org.id, { coversOverage: false });
    // The bill issued for this renewal (plan + any extra usage add-on) is now paid.
    if (org.period_end) await admin.from("org_bills").update({ status: "paid" }).eq("org_id", org.id).eq("period_end", org.period_end).eq("status", "scheduled");
    await logAdminAction(admin, { adminId: null, action: "org_autopay_charged", details: { org_id: org.id, payment_id: pay.id, amount_inr: total } });
  } else if (event.event === "subscription.halted" || event.event === "subscription.cancelled" || event.event === "subscription.completed") {
    // Autopay stopped (card or mandate failed, or cancelled): the employer pays manually from here.
    // A charge that never happened collected no add-on either: the billed extra goes back to "owed".
    await admin.from("organizations").update({ autopay: false, overage_billed_inr: 0, ...(event.event === "subscription.halted" ? { payment_status: "due" } : {}) }).eq("id", org.id);
    if (org.period_end) await admin.from("org_bills").update({ status: "failed" }).eq("org_id", org.id).eq("period_end", org.period_end).eq("status", "scheduled");
    await logAdminAction(admin, { adminId: null, action: "org_autopay_stopped", details: { org_id: org.id, event: event.event } });
  }
  return NextResponse.json({ ok: true });
}
