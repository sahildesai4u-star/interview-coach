import { NextResponse } from "next/server";
import { requireAdmin, requireSuperAdmin, logAdminAction } from "@/lib/admin";
import { addMemberByEmail, planAllowance, slugify, TRIAL_DAYS } from "@/lib/orgs";
import { siteOrigin } from "@/lib/invite-mail";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";

const STATUSES = ["new", "contacted", "in_discussion", "approved", "not_going_ahead"];

// Update an access request's status or notes (any admin).
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { status?: string; admin_notes?: string };
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status) || body.status === "approved") return NextResponse.json({ error: "Use Approve to create a workspace." }, { status: 400 });
    update.status = body.status;
  }
  if (body.admin_notes !== undefined) update.admin_notes = String(body.admin_notes).slice(0, 4000);
  const { error } = await ctx.admin.from("employer_requests").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: "Couldn't save." }, { status: 500 });
  await logAdminAction(ctx.admin, { adminId: ctx.user.id, action: "employer_request_update", details: { id, ...update } });
  return NextResponse.json({ ok: true });
}

// Approve: create an active workspace on the chosen plan and add the requester as owner (super admins).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Only a super admin can approve workspaces." }, { status: 403 });
  const { admin, user } = ctx;
  const body = (await request.json().catch(() => ({}))) as { plan?: string };
  const plan = (body.plan && body.plan in ORG_PLANS ? body.plan : "trial") as OrgPlan;

  const { data: req } = await admin.from("employer_requests").select("*").eq("id", id).single();
  if (!req) return NextResponse.json({ error: "Request not found." }, { status: 404 });
  if (req.org_id) return NextResponse.json({ error: "Already approved." }, { status: 409 });

  const { data: org, error } = await admin
    .from("organizations")
    .insert({ name: req.company, slug: slugify(req.company), status: "active", plan, ...planAllowance(plan), period_end: plan === "trial" ? new Date(Date.now() + TRIAL_DAYS * 86400000).toISOString() : null })
    .select("id, name")
    .single();
  if (error || !org) return NextResponse.json({ error: "Couldn't create the workspace." }, { status: 500 });

  const member = await addMemberByEmail(admin, { orgId: org.id, orgName: org.name, email: req.email, role: "owner", origin: siteOrigin(request), direct: true });
  await admin.from("employer_requests").update({ status: "approved", org_id: org.id, updated_at: new Date().toISOString() }).eq("id", id);
  await logAdminAction(admin, { adminId: user.id, action: "employer_approved", targetEmail: req.email, details: { org_id: org.id, plan, member: member.status } });
  return NextResponse.json({ ok: true, orgId: org.id, member });
}
