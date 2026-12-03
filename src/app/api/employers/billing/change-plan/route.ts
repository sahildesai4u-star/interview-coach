import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/employers";
import { isOn } from "@/lib/switches";
import { dropAutopay, loadBilling, startsOnPayment } from "@/lib/org-billing";
import { raiseOrgTicket, resolveOrgTickets } from "@/lib/org-tickets";
import { fmtDate } from "@/lib/billing";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { logAdminAction } from "@/lib/admin";

// Employer picks a new plan. On a monthly plan it takes effect at the next billing date, and it happens even if no admin
// ever opens the ticket. From the trial or pay-as-you-go the new plan is queued and starts the moment it is paid for
// (never before), so nothing paid can be used for free. Picking your current plan withdraws a queued change.
export async function POST(request: Request) {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  if (!(await isOn("employer_plan_requests"))) return NextResponse.json({ error: "Plan requests are paused for maintenance. Please email us from Help & support." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { plan?: string; note?: string };
  const plan = body.plan as OrgPlan;
  const target = ORG_PLANS[plan];
  if (!target) return NextResponse.json({ error: "Choose a plan." }, { status: 400 });
  if (!target.selfServe && plan !== g.org.plan) return NextResponse.json({ error: "That plan is arranged with our team. Tell us what you need in a message instead." }, { status: 400 });
  if (plan === "trial" && g.org.plan !== "trial") return NextResponse.json({ error: "The free trial is only for new workspaces." }, { status: 400 });

  const { org } = await loadBilling(g.admin, g.org.id);
  if (!org) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  const note = String(body.note || "").trim().slice(0, 1000);
  const cur = ORG_PLANS[org.plan as OrgPlan];

  if (plan === org.plan) {
    if (!org.pending_plan) return NextResponse.json({ error: "That is already your plan." }, { status: 400 });
    await g.admin.from("organizations").update({ pending_plan: null, pending_effective: null }).eq("id", org.id);
    await resolveOrgTickets(g.admin, org.id, "plan_change");
    return NextResponse.json({ ok: true, message: "Your queued plan change has been withdrawn. You stay on " + cur.label + "." });
  }
  if (org.cancel_at) return NextResponse.json({ error: "Your cancellation is pending. Withdraw it first if you want to change plan instead." }, { status: 400 });

  // Autopay amounts are fixed, so a plan change stops autopay; the employer can set it up again after the change.
  if (org.autopay || org.autopay_ref) await dropAutopay(g.admin, org);
  const immediate = startsOnPayment(org.plan);
  if (immediate) {
    // Queued until paid: the workspace keeps its current plan and limits until the payment lands.
    const { error } = await g.admin.from("organizations").update({ pending_plan: plan, pending_effective: new Date().toISOString() }).eq("id", org.id);
    if (error) return NextResponse.json({ error: "Couldn't change the plan." }, { status: 500 });
  } else {
    if (!org.period_end) return NextResponse.json({ error: "No billing date is set yet. Please contact support." }, { status: 400 });
    await g.admin.from("organizations").update({ pending_plan: plan, pending_effective: org.period_end }).eq("id", org.id);
  }

  await resolveOrgTickets(g.admin, org.id, "plan_change");
  await raiseOrgTicket(g.admin, {
    userId: g.user.id,
    email: g.user.email ?? null,
    orgId: org.id,
    kind: "plan_change",
    subject: `Plan change: ${cur.label} to ${target.label} (${org.name})`,
    message: `${org.name} asked to move from ${cur.label} to ${target.label}. ${immediate ? "It starts as soon as it is paid for." : `It starts at the next billing date, ${fmtDate(org.period_end)}, and is already queued.`}${note ? `\n\nNote from the employer: ${note}` : ""}`,
    payload: { from: org.plan, to: plan, effective: immediate ? "on_payment" : org.period_end },
  });
  await logAdminAction(g.admin, { adminId: null, action: "org_plan_change_requested", details: { org_id: org.id, from: org.plan, to: plan, by: g.user.email } });
  return NextResponse.json({
    ok: true,
    message: immediate ? `${target.label} is ready. Pay from this page and it starts straight away. Until then you stay on ${cur.label}.` : `${target.label} will start on ${fmtDate(org.period_end)}, your next billing date. Until then you stay on ${cur.label}.`,
  });
}
