import { NextResponse } from "next/server";
import { requireSuperAdmin, logAdminAction } from "@/lib/admin";
import { planAllowance } from "@/lib/orgs";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";

// Super admins: status, plan, included amounts, and starting a new usage period.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Only a super admin can change plans and status." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as {
    status?: string; plan?: string; included_interviews?: number; included_screens?: number; resetPeriod?: boolean; name?: string;
  };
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
  await logAdminAction(ctx.admin, { adminId: ctx.user.id, action: "org_update", details: { org_id: id, ...update } });
  return NextResponse.json({ ok: true });
}
