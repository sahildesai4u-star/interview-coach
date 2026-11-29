import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/employers";
import { isOn } from "@/lib/switches";
import { loadBilling, nextCharge, razorpay } from "@/lib/org-billing";
import { ORG_GST_PERCENT, ORG_PLANS, type OrgPlan } from "@/lib/config";
import { isRecurring } from "@/lib/billing";

// Starts Razorpay autopay for the monthly plan. The monthly amount is fixed when autopay is set up (plan price + GST;
// extra usage is billed separately), and the first charge happens on the next billing date.
export async function POST() {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  if (!(await isOn("employer_online_payments"))) return NextResponse.json({ error: "Autopay is paused for maintenance. Please try again later." }, { status: 503 });
  const { org, bill } = await loadBilling(g.admin, g.org.id);
  if (!org) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  if (!isRecurring(org.plan) || org.plan === "trial") return NextResponse.json({ error: "Autopay is for monthly plans." }, { status: 400 });
  if (org.autopay) return NextResponse.json({ error: "Autopay is already on." }, { status: 400 });
  if (org.cancel_at) return NextResponse.json({ error: "Your cancellation is pending. Withdraw it before setting up autopay." }, { status: 400 });
  if (org.pending_plan) return NextResponse.json({ error: "A plan change is queued. Set up autopay after it starts, so the amount is right." }, { status: 400 });

  const charge = nextCharge(org, bill, { includeCurrentOverage: false });
  const plan = ORG_PLANS[org.plan as OrgPlan];
  const rp = await razorpay<{ id?: string; error?: { description?: string } }>("/plans", {
    method: "POST",
    body: { period: "monthly", interval: 1, item: { name: ORG_GST_PERCENT > 0 ? `Interviewly ${plan.label} (incl. GST)` : `Interviewly ${plan.label}`, amount: (charge.base + Math.round((charge.base * ORG_GST_PERCENT) / 100)) * 100, currency: "INR" }, notes: { org_id: org.id } },
  });
  if (!rp.ok || !rp.data.id) {
    console.error("Razorpay plan failed", rp.status, JSON.stringify(rp.data).slice(0, 300));
    return NextResponse.json({ error: "Autopay isn't available on our payment account yet. You can still pay each month from this page." }, { status: 502 });
  }
  const startAt = Math.max(Math.floor(Date.now() / 1000) + 600, org.period_end ? Math.floor(new Date(org.period_end).getTime() / 1000) : 0);
  const sub = await razorpay<{ id?: string; error?: { description?: string } }>("/subscriptions", {
    method: "POST",
    body: { plan_id: rp.data.id, total_count: 120, quantity: 1, customer_notify: 1, start_at: startAt, notes: { org_id: org.id, user_id: g.user.id } },
  });
  if (!sub.ok || !sub.data.id) {
    console.error("Razorpay subscription failed", sub.status, JSON.stringify(sub.data).slice(0, 300));
    return NextResponse.json({ error: "Couldn't start autopay. You can still pay each month from this page." }, { status: 502 });
  }
  // Remember the subscription now; autopay switches on only after the employer approves it in the payment window.
  await g.admin.from("organizations").update({ autopay_ref: sub.data.id }).eq("id", org.id);
  return NextResponse.json({ keyId: process.env.RAZORPAY_KEY_ID, subscriptionId: sub.data.id, email: g.user.email, description: `${plan.label} autopay` });
}
