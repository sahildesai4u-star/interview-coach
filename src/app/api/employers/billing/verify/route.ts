import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireOwner } from "@/lib/employers";
import { renewOrg } from "@/lib/org-billing";
import { planAllowance } from "@/lib/orgs";
import { logAdminAction } from "@/lib/admin";
import { TEST_PACK } from "@/lib/config";

// Confirms an employer plan payment with Razorpay's signature, then starts the new month exactly once.
export async function POST(request: Request) {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  const body = (await request.json().catch(() => ({}))) as { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string };
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return NextResponse.json({ error: "Payments are not set up." }, { status: 503 });
  const expected = crypto.createHmac("sha256", secret).update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`).digest("hex");
  const sig = String(body.razorpay_signature || "");
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
    return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
  }

  // Only the first verification of a "created" payment for THIS organization delivers anything.
  const { data: payment } = await g.admin
    .from("org_payments")
    .update({ status: "paid", provider_payment_id: body.razorpay_payment_id })
    .eq("provider_order_id", body.razorpay_order_id)
    .eq("org_id", g.org.id)
    .eq("status", "created")
    .select("*")
    .maybeSingle();
  if (!payment) return NextResponse.json({ ok: true });

  if (payment.plan === "test_pack") {
    await g.admin.from("organizations").update({ included_tests: (g.org.included_tests || 0) + TEST_PACK.tests }).eq("id", g.org.id);
  } else if (payment.plan === "payg" && g.org.plan === "payg") {
    await g.admin.from("organizations").update({ ...planAllowance("payg"), used_interviews: 0, used_screens: 0, used_tests: 0, period_start: new Date().toISOString(), payment_status: "paid", last_paid_at: new Date().toISOString() }).eq("id", g.org.id);
  } else {
    await renewOrg(g.admin, g.org.id, { coversOverage: true });
  }
  await logAdminAction(g.admin, { adminId: null, action: "org_payment", details: { org_id: g.org.id, plan: payment.plan, amount_inr: payment.amount_inr, gst_inr: payment.gst_inr, payment_id: body.razorpay_payment_id } });
  return NextResponse.json({ ok: true });
}
