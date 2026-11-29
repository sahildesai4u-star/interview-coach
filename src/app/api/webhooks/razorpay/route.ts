import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { renewOrg } from "@/lib/org-billing";
import { logAdminAction } from "@/lib/admin";

// Razorpay -> us. Set up in the Razorpay dashboard (Webhooks) with RAZORPAY_WEBHOOK_SECRET, events:
// subscription.charged, subscription.halted, subscription.cancelled, subscription.completed.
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
  const event = JSON.parse(raw) as { event?: string; payload?: { subscription?: { entity?: { id?: string } }; payment?: { entity?: { id?: string; amount?: number } } } };
  const subId = event.payload?.subscription?.entity?.id;
  if (!subId) return NextResponse.json({ ok: true });
  const admin = createAdminClient();
  const { data: org } = await admin.from("organizations").select("id, plan, autopay_ref").eq("autopay_ref", subId).maybeSingle();
  if (!org) return NextResponse.json({ ok: true }); // not ours (or autopay since removed)

  if (event.event === "subscription.charged") {
    const pay = event.payload?.payment?.entity;
    if (!pay?.id) return NextResponse.json({ ok: true });
    const total = Math.round((pay.amount || 0) / 100);
    const { error } = await admin.from("org_payments").insert({ org_id: org.id, plan: org.plan, amount_inr: total, provider_order_id: `sub_${pay.id}`, provider_payment_id: pay.id, status: "paid" });
    if (error) return NextResponse.json({ ok: true }); // already processed: Razorpay retries webhooks
    await renewOrg(admin, org.id, { coversOverage: false });
    await logAdminAction(admin, { adminId: null, action: "org_autopay_charged", details: { org_id: org.id, payment_id: pay.id, amount_inr: total } });
  } else if (event.event === "subscription.halted" || event.event === "subscription.cancelled" || event.event === "subscription.completed") {
    // Autopay stopped (card or mandate failed, or cancelled): the employer pays manually from here.
    await admin.from("organizations").update({ autopay: false, ...(event.event === "subscription.halted" ? { payment_status: "due" } : {}) }).eq("id", org.id);
    await logAdminAction(admin, { adminId: null, action: "org_autopay_stopped", details: { org_id: org.id, event: event.event } });
  }
  return NextResponse.json({ ok: true });
}
