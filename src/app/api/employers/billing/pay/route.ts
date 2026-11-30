import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/employers";
import { isOn } from "@/lib/switches";
import { loadBilling, nextCharge, razorpay } from "@/lib/org-billing";
import { ORG_PLANS, TEST_PACK, type OrgPlan } from "@/lib/config";
import { isRecurring } from "@/lib/billing";

// Owner pays for the coming month (or buys a Pay-as-you-go pack). Amount is worked out here, never taken from the browser.
export async function POST(request: Request) {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  if (!(await isOn("employer_online_payments"))) return NextResponse.json({ error: "Online payments are paused for maintenance. Please try again later." }, { status: 503 });
  const { org, bill } = await loadBilling(g.admin, g.org.id);
  if (!org) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });

  const plan = org.plan as OrgPlan;
  const wantsPack = Boolean(((await request.json().catch(() => ({}))) as { testPack?: boolean }).testPack);
  if (wantsPack) {
    // A one-off pack of tests, added to the workspace's test allowance (counts on the trial and Tests plans).
    const base = TEST_PACK.priceInr;
    const gst = Math.round((base * Number(process.env.ORG_GST_PERCENT ?? 0)) / 100);
    const res = await razorpay<{ id?: string; error?: { description?: string } }>("/orders", {
      method: "POST",
      body: { amount: (base + gst) * 100, currency: "INR", receipt: `org_tp_${org.id.slice(0, 8)}_${Date.now()}`.slice(0, 40), notes: { org_id: org.id, user_id: g.user.id, purpose: "org_test_pack" } },
    });
    if (!res.ok || !res.data.id) return NextResponse.json({ error: "Couldn't start the payment. Please try again." }, { status: 502 });
    await g.admin.from("org_payments").insert({ org_id: org.id, user_id: g.user.id, plan: "test_pack", amount_inr: base, gst_inr: gst, provider_order_id: res.data.id });
    return NextResponse.json({ keyId: process.env.RAZORPAY_KEY_ID, orderId: res.data.id, amount: (base + gst) * 100, currency: "INR", email: g.user.email, description: `Test pack: ${TEST_PACK.tests} tests` });
  }
  const payg = plan === "payg";
  if (!payg && (!isRecurring(plan) || plan === "trial")) return NextResponse.json({ error: "Your plan has nothing to pay right now." }, { status: 400 });
  if (!payg && org.payment_status === "paid") return NextResponse.json({ error: "You're paid up for this month." }, { status: 400 });

  const charge = payg
    ? (() => { const base = ORG_PLANS.payg.priceInr; const gst = Math.round((base * Number(process.env.ORG_GST_PERCENT ?? 0)) / 100); return { plan, base, overage: 0, subtotal: base, gst, total: base + gst }; })()
    : nextCharge(org, bill, { includeCurrentOverage: true });
  if (charge.total <= 0) return NextResponse.json({ error: "Nothing to pay." }, { status: 400 });

  const res = await razorpay<{ id?: string; amount?: number; error?: { description?: string } }>("/orders", {
    method: "POST",
    body: {
      amount: charge.total * 100,
      currency: "INR",
      receipt: `org_${org.id.slice(0, 8)}_${Date.now()}`.slice(0, 40),
      notes: { org_id: org.id, user_id: g.user.id, purpose: payg ? "org_payg" : "org_plan", plan: charge.plan },
    },
  });
  if (!res.ok || !res.data.id) {
    console.error("Razorpay org order failed", res.status, JSON.stringify(res.data).slice(0, 300));
    return NextResponse.json({ error: res.status === 503 ? "Payments are being set up. Please try again soon." : "Couldn't start the payment. Please try again." }, { status: 502 });
  }

  await g.admin.from("org_payments").insert({
    org_id: org.id,
    user_id: g.user.id,
    plan: charge.plan,
    amount_inr: charge.subtotal,
    gst_inr: charge.gst,
    provider_order_id: res.data.id,
    period_for: org.period_end,
  });
  const label = payg ? "Pay as you go pack" : `${ORG_PLANS[charge.plan].label} plan, 1 month${charge.overage ? " + extra usage" : ""}`;
  return NextResponse.json({ keyId: process.env.RAZORPAY_KEY_ID, orderId: res.data.id, amount: charge.total * 100, currency: "INR", email: g.user.email, description: Number(process.env.ORG_GST_PERCENT ?? 0) > 0 ? `${label} (incl. GST)` : label });
}
