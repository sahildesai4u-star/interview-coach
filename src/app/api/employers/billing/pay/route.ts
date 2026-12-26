import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/employers";
import { isOn } from "@/lib/switches";
import { chargeTarget, loadBilling, nextCharge, razorpay } from "@/lib/org-billing";
import { outstandingExtra } from "@/lib/org-bills";
import { ORG_PLANS, TEST_PACK } from "@/lib/config";
import { isRecurring } from "@/lib/billing";

// Without a saved order a payment could never be matched to its workspace, so the payment window is not opened.
function unsaved(reason: string) {
  console.error("Couldn't save the employer order", reason);
  return NextResponse.json({ error: "Couldn't start the payment. Please try again." }, { status: 500 });
}

// Owner pays for the coming month (or buys a Pay-as-you-go pack). Amount is worked out here, never taken from the browser.
export async function POST(request: Request) {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  if (!(await isOn("employer_online_payments"))) return NextResponse.json({ error: "Online payments are paused for maintenance. Please try again later." }, { status: 503 });
  const { org, bill } = await loadBilling(g.admin, g.org.id);
  if (!org) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });

  const reqBody = (await request.json().catch(() => ({}))) as { testPack?: boolean; extraOnly?: boolean };
  const wantsPack = Boolean(reqBody.testPack);
  if (reqBody.extraOnly) {
    // Pay just the extra usage owed so far (for example when the autopay method can't carry it).
    const extra = outstandingExtra(org);
    if (extra <= 0) return NextResponse.json({ error: "There is no extra usage to pay." }, { status: 400 });
    const g2 = Math.round((extra * Number(process.env.ORG_GST_PERCENT ?? 0)) / 100);
    const res = await razorpay<{ id?: string }>("/orders", {
      method: "POST",
      body: { amount: (extra + g2) * 100, currency: "INR", receipt: `org_ex_${org.id.slice(0, 8)}_${Date.now()}`.slice(0, 40), notes: { org_id: org.id, user_id: g.user.id, purpose: "org_overage" } },
    });
    if (!res.ok || !res.data.id) return NextResponse.json({ error: "Couldn't start the payment. Please try again." }, { status: 502 });
    const { error: saveError } = await g.admin.from("org_payments").insert({ org_id: org.id, user_id: g.user.id, plan: "overage", amount_inr: extra, gst_inr: g2, provider_order_id: res.data.id, period_for: org.period_end ?? null });
    if (saveError) return unsaved(saveError.message);
    return NextResponse.json({ keyId: process.env.RAZORPAY_KEY_ID, orderId: res.data.id, amount: (extra + g2) * 100, currency: "INR", email: g.user.email, description: "Extra usage" });
  }
  if (wantsPack) {
    // Starter and Growth already include tests; packs top up the trial and the Tests plan.
    if (org.plan !== "trial" && org.plan !== "tests") return NextResponse.json({ error: "Tests are already included in your plan." }, { status: 400 });
    // A one-off pack of tests, added to the workspace's test allowance (counts on the trial and Tests plans).
    const base = TEST_PACK.priceInr;
    const gst = Math.round((base * Number(process.env.ORG_GST_PERCENT ?? 0)) / 100);
    const res = await razorpay<{ id?: string; error?: { description?: string } }>("/orders", {
      method: "POST",
      body: { amount: (base + gst) * 100, currency: "INR", receipt: `org_tp_${org.id.slice(0, 8)}_${Date.now()}`.slice(0, 40), notes: { org_id: org.id, user_id: g.user.id, purpose: "org_test_pack" } },
    });
    if (!res.ok || !res.data.id) return NextResponse.json({ error: "Couldn't start the payment. Please try again." }, { status: 502 });
    const { error: saveError } = await g.admin.from("org_payments").insert({ org_id: org.id, user_id: g.user.id, plan: "test_pack", amount_inr: base, gst_inr: gst, provider_order_id: res.data.id });
    if (saveError) return unsaved(saveError.message);
    return NextResponse.json({ keyId: process.env.RAZORPAY_KEY_ID, orderId: res.data.id, amount: (base + gst) * 100, currency: "INR", email: g.user.email, description: `Test pack: ${TEST_PACK.tests} tests` });
  }
  // Pay for exactly the plan the workspace is on or moving to (a plan chosen from trial or pay-as-you-go starts once paid).
  const { plan, switching } = chargeTarget(org);
  const payg = plan === "payg";
  if (plan === "trial" || (!payg && !isRecurring(plan))) return NextResponse.json({ error: "Your plan has nothing to pay right now." }, { status: 400 });
  if (!payg && !switching && org.payment_status === "paid") return NextResponse.json({ error: "You're paid up for this month." }, { status: 400 });

  const charge = nextCharge(org, bill, { includeCurrentOverage: isRecurring(org.plan) && org.plan !== "trial" });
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

  const { error: saveError } = await g.admin.from("org_payments").insert({
    org_id: org.id,
    user_id: g.user.id,
    plan: charge.plan,
    amount_inr: charge.subtotal,
    gst_inr: charge.gst,
    provider_order_id: res.data.id,
    period_for: org.period_end ?? null,
  });
  if (saveError) return unsaved(saveError.message);
  const label = payg ? "Pay as you go pack" : `${ORG_PLANS[charge.plan].label} plan, 1 month${charge.overage ? " + extra usage" : ""}`;
  return NextResponse.json({ keyId: process.env.RAZORPAY_KEY_ID, orderId: res.data.id, amount: charge.total * 100, currency: "INR", email: g.user.email, description: Number(process.env.ORG_GST_PERCENT ?? 0) > 0 ? `${label} (incl. GST)` : label });
}
