import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/employers";
import { isOn } from "@/lib/switches";
import { loadBilling } from "@/lib/org-billing";
import { raiseOrgTicket, resolveOrgTickets } from "@/lib/org-tickets";
import { fmtDate, isRecurring } from "@/lib/billing";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { logAdminAction } from "@/lib/admin";
import { razorpay } from "@/lib/org-billing";

// Cancellation is raised as a ticket. The month already paid is kept (charged in advance, no refund), then access ends.
export async function POST(request: Request) {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  if (!(await isOn("employer_plan_requests"))) return NextResponse.json({ error: "Plan requests are paused for maintenance. Please email us from Help & support." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { reason?: string };
  const { org } = await loadBilling(g.admin, g.org.id);
  if (!org) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  if (!isRecurring(org.plan) || org.plan === "trial") return NextResponse.json({ error: "Your plan has nothing to cancel. A trial simply ends, and Pay as you go has no renewal." }, { status: 400 });
  if (org.cancel_at) return NextResponse.json({ error: "Your cancellation is already requested." }, { status: 400 });
  if (!org.period_end) return NextResponse.json({ error: "No billing date is set yet. Please contact support." }, { status: 400 });

  await g.admin.from("organizations").update({ cancel_at: org.period_end, pending_plan: null, pending_effective: null }).eq("id", org.id);
  if (org.autopay_ref) {
    // Stop future charges at the end of the paid month. Best effort: the cancellation stands even if this call fails.
    await razorpay(`/subscriptions/${org.autopay_ref}/cancel`, { method: "POST", body: { cancel_at_cycle_end: 1 } }).catch(() => null);
    await g.admin.from("organizations").update({ autopay: false }).eq("id", org.id);
  }
  await resolveOrgTickets(g.admin, org.id, "plan_change");
  const reason = String(body.reason || "").trim().slice(0, 1000);
  await raiseOrgTicket(g.admin, {
    userId: g.user.id,
    email: g.user.email ?? null,
    orgId: org.id,
    kind: "cancellation",
    subject: `Cancellation request: ${org.name} (${ORG_PLANS[org.plan as OrgPlan].label})`,
    message: `${org.name} asked to cancel. Access continues until ${fmtDate(org.period_end)}, the end of the month already paid. They are not refunded for that month.${reason ? `\n\nReason: ${reason}` : ""}`,
    payload: { plan: org.plan, cancel_at: org.period_end },
  });
  await logAdminAction(g.admin, { adminId: null, action: "org_cancellation_requested", details: { org_id: org.id, by: g.user.email } });
  return NextResponse.json({ ok: true, message: `We've received your request. You can keep using ${org.name}'s workspace until ${fmtDate(org.period_end)}. You can withdraw the cancellation any time before then.` });
}

// Withdraws a pending cancellation before the date.
export async function DELETE() {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  const { org } = await loadBilling(g.admin, g.org.id);
  if (!org?.cancel_at) return NextResponse.json({ error: "There is no cancellation to withdraw." }, { status: 400 });
  if (new Date(org.cancel_at).getTime() <= Date.now()) return NextResponse.json({ error: "The cancellation date has passed. Please contact support to reactivate." }, { status: 400 });
  await g.admin.from("organizations").update({ cancel_at: null }).eq("id", org.id);
  await resolveOrgTickets(g.admin, org.id, "cancellation");
  await logAdminAction(g.admin, { adminId: null, action: "org_cancellation_withdrawn", details: { org_id: org.id, by: g.user.email } });
  return NextResponse.json({ ok: true, message: "Cancellation withdrawn. Your plan continues as normal." });
}
