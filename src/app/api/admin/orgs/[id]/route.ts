import { NextResponse } from "next/server";
import { requireAdmin, logAdminAction } from "@/lib/admin";
import { planAllowance } from "@/lib/orgs";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { isRecurring } from "@/lib/billing";
import { renewOrg, startPlanNow, startsOnPayment, loadBilling, dropAutopay } from "@/lib/org-billing";
import { resolveOrgTickets } from "@/lib/org-tickets";

type Body = {
  status?: string; plan?: string; included_interviews?: number; included_screens?: number; resetPeriod?: boolean; name?: string;
  planChange?: { plan: string; effective: string };            // any admin: change plan now or on a date
  clearPending?: boolean;                                        // any admin: drop a queued plan change
  retain?: boolean;                                              // any admin: drop a cancellation (retention)
  deactivate?: boolean; activate?: boolean;                      // any admin: close or reopen the account
  override?: { until: string | null; reason?: string };          // super admin: keep working past an unpaid date
  priceOverride?: number | null;                                 // super admin: custom monthly price
  seatsOverride?: number | null;                                // super admin: extra HR logins
  recordPayment?: boolean;                                       // super admin: payment received outside Razorpay
  waive?: boolean;                                               // super admin: mark this month as waived
};

const SUPER_ONLY: (keyof Body)[] = ["status", "plan", "included_interviews", "included_screens", "resetPeriod", "name", "override", "priceOverride", "seatsOverride", "recordPayment", "waive"];

// Plan changes with an effective date, retention and (de)activation are open to every admin.
// Allowances, status, billing overrides and recorded payments stay with super admins.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as Body;
  if (ctx.level !== "super" && SUPER_ONLY.some((k) => body[k] !== undefined)) {
    return NextResponse.json({ error: "Only a super admin can do that." }, { status: 403 });
  }
  const { org } = await loadBilling(ctx.admin, id);
  if (!org) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  const log = (action: string, details: Record<string, unknown>) => logAdminAction(ctx.admin, { adminId: ctx.user.id, action, details: { org_id: id, ...details } });

  // ---- Plan change with an effective date
  if (body.planChange) {
    const plan = body.planChange.plan as OrgPlan;
    if (!(plan in ORG_PLANS)) return NextResponse.json({ error: "Unknown plan." }, { status: 400 });
    const eff = body.planChange.effective;
    const today = new Date().toISOString().slice(0, 10);
    if (eff !== "now" && !/^\d{4}-\d{2}-\d{2}$/.test(eff)) return NextResponse.json({ error: "Pick an effective date." }, { status: 400 });
    if (eff !== "now" && eff < today) return NextResponse.json({ error: "The effective date can't be in the past." }, { status: 400 });
    if (plan === org.plan) return NextResponse.json({ error: "That is already the current plan." }, { status: 400 });
    // Support admins move customers between self-serve paid plans only; custom, founding and trial plans are super-admin decisions.
    if (ctx.level !== "super" && (!ORG_PLANS[plan].selfServe || plan === "trial")) return NextResponse.json({ error: "Only a super admin can set that plan." }, { status: 403 });

    if (org.autopay || org.autopay_ref) await dropAutopay(ctx.admin, org);
    if (eff === "now" || eff === today) {
      const wasRecurring = isRecurring(org.plan) && org.plan !== "trial";
      if (wasRecurring && isRecurring(plan) && plan !== "trial") {
        // Mid-month switch between monthly plans: allowance changes now, the new price starts at the next payment.
        await ctx.admin.from("organizations").update({ plan, ...planAllowance(plan), pending_plan: null, pending_effective: null }).eq("id", id);
      } else if (ctx.level !== "super" && startsOnPayment(org.plan)) {
        // From trial or pay-as-you-go a support admin can only queue the plan; it starts when the customer pays.
        await ctx.admin.from("organizations").update({ pending_plan: plan, pending_effective: new Date().toISOString() }).eq("id", id);
      } else if (!(await startPlanNow(ctx.admin, id, plan))) {
        return NextResponse.json({ error: "Couldn't change the plan." }, { status: 500 });
      }
    } else {
      await ctx.admin.from("organizations").update({ pending_plan: plan, pending_effective: new Date(`${eff}T00:00:00+05:30`).toISOString() }).eq("id", id);
    }
    await resolveOrgTickets(ctx.admin, id, "plan_change");
    await log("org_plan_change", { from: org.plan, to: plan, effective: eff });
    return NextResponse.json({ ok: true });
  }

  if (body.clearPending) {
    await ctx.admin.from("organizations").update({ pending_plan: null, pending_effective: null }).eq("id", id);
    await resolveOrgTickets(ctx.admin, id, "plan_change");
    await log("org_plan_change_cancelled", { was: org.pending_plan });
    return NextResponse.json({ ok: true });
  }

  // ---- Retention and activation (any admin)
  if (body.retain) {
    await ctx.admin.from("organizations").update({ cancel_at: null, status: "active" }).eq("id", id);
    await resolveOrgTickets(ctx.admin, id, "cancellation");
    await log("org_retained", {});
    return NextResponse.json({ ok: true });
  }
  if (body.deactivate) {
    await ctx.admin.from("organizations").update({ status: "suspended", cancel_at: org.cancel_at || new Date().toISOString() }).eq("id", id);
    await resolveOrgTickets(ctx.admin, id, "cancellation");
    await log("org_deactivated", {});
    return NextResponse.json({ ok: true });
  }
  if (body.activate) {
    // Approving a new (pending) employer is a super-admin decision, as on the requests page.
    if (org.status === "pending" && ctx.level !== "super") return NextResponse.json({ error: "Only a super admin can approve a new workspace." }, { status: 403 });
    await ctx.admin.from("organizations").update({ status: "active", cancel_at: null }).eq("id", id);
    await log("org_activated", {});
    return NextResponse.json({ ok: true });
  }

  // ---- Super admin: billing overrides and offline payments
  if (body.override !== undefined) {
    const until = body.override.until;
    if (until !== null && Number.isNaN(Date.parse(until))) return NextResponse.json({ error: "Pick a valid date." }, { status: 400 });
    await ctx.admin.from("org_billing_admin").upsert({ org_id: id, override_until: until, override_reason: until ? String(body.override.reason || "").slice(0, 500) : null, override_by: until ? ctx.user.id : null, updated_at: new Date().toISOString() }, { onConflict: "org_id" });
    await log("org_billing_override", { until, reason: body.override.reason || null });
    return NextResponse.json({ ok: true });
  }
  if (body.priceOverride !== undefined) {
    const n = body.priceOverride === null ? null : Math.round(Number(body.priceOverride));
    if (n !== null && (!Number.isFinite(n) || n < 0 || n > 10000000)) return NextResponse.json({ error: "Enter a price in rupees." }, { status: 400 });
    if (org.autopay || org.autopay_ref) await dropAutopay(ctx.admin, org);
    await ctx.admin.from("org_billing_admin").upsert({ org_id: id, price_override_inr: n, updated_at: new Date().toISOString() }, { onConflict: "org_id" });
    await log("org_price_override", { price_inr: n });
    return NextResponse.json({ ok: true });
  }
  if (body.seatsOverride !== undefined) {
    const n = body.seatsOverride === null ? null : Math.round(Number(body.seatsOverride));
    if (n !== null && (!Number.isFinite(n) || n < 1 || n > 500)) return NextResponse.json({ error: "Seats must be between 1 and 500." }, { status: 400 });
    await ctx.admin.from("org_billing_admin").upsert({ org_id: id, seats_override: n, updated_at: new Date().toISOString() }, { onConflict: "org_id" });
    await log("org_seats_override", { seats: n });
    return NextResponse.json({ ok: true });
  }
  if (body.recordPayment) {
    if (!isRecurring(org.plan) || org.plan === "trial") return NextResponse.json({ error: "This plan has no monthly payment to record." }, { status: 400 });
    const r = await renewOrg(ctx.admin, id, { coversOverage: true });
    if (!r) return NextResponse.json({ error: "Couldn't record the payment." }, { status: 500 });
    await log("org_payment_recorded", { plan: r.plan, applied_pending: r.appliedPending });
    return NextResponse.json({ ok: true });
  }
  if (body.waive) {
    await ctx.admin.from("organizations").update({ payment_status: "waived" }).eq("id", id);
    await log("org_payment_waived", {});
    return NextResponse.json({ ok: true });
  }

  // ---- Super admin: existing settings
  const update: Record<string, unknown> = {};
  if (body.status !== undefined) {
    if (!["pending", "active", "suspended"].includes(body.status)) return NextResponse.json({ error: "Unknown status." }, { status: 400 });
    update.status = body.status;
  }
  if (body.plan !== undefined) {
    if (!(body.plan in ORG_PLANS)) return NextResponse.json({ error: "Unknown plan." }, { status: 400 });
    update.plan = body.plan;
    Object.assign(update, planAllowance(body.plan as OrgPlan));
  }
  for (const k of ["included_interviews", "included_screens"] as const) {
    if (body[k] !== undefined) {
      const n = Math.round(Number(body[k]));
      if (!Number.isFinite(n) || n < 0 || n > 1000000) return NextResponse.json({ error: "Included amounts must be 0 or more." }, { status: 400 });
      update[k] = n;
    }
  }
  if (body.name !== undefined) {
    const name = String(body.name).trim().slice(0, 150);
    if (!name) return NextResponse.json({ error: "Name can't be empty." }, { status: 400 });
    update.name = name;
  }
  if (body.resetPeriod) Object.assign(update, { used_interviews: 0, used_screens: 0, period_start: new Date().toISOString() });
  if (!Object.keys(update).length) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const { error } = await ctx.admin.from("organizations").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: "Couldn't save." }, { status: 500 });
  await log("org_update", update);
  return NextResponse.json({ ok: true });
}
