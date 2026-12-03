import { NextResponse } from "next/server";
import { requireAdmin, logAdminAction } from "@/lib/admin";
import { addMemberByEmail } from "@/lib/orgs";
import { siteOrigin } from "@/lib/invite-mail";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Add a recruiter or owner by email (any admin).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { email?: string; role?: string };
  const email = String(body.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  const { data: org } = await ctx.admin.from("organizations").select("id, name").eq("id", id).single();
  if (!org) return NextResponse.json({ error: "Organization not found." }, { status: 404 });
  const res = await addMemberByEmail(ctx.admin, { orgId: id, orgName: org.name, email, role: body.role === "owner" ? "owner" : "recruiter", origin: siteOrigin(request), direct: true });
  if (res.status === "admin") return NextResponse.json({ error: "Admin accounts can't be employer members. Use a separate email." }, { status: 400 });
  if (res.status === "seat_limit") return NextResponse.json({ error: `This plan allows ${res.limit} login${res.limit === 1 ? "" : "s"}. A super admin can raise the limit for this workspace.` }, { status: 400 });
  if (res.status === "failed") return NextResponse.json({ error: "Couldn't add the member." }, { status: 500 });
  await logAdminAction(ctx.admin, { adminId: ctx.user.id, action: "org_member_add", targetEmail: email, details: { org_id: id, ...res } });
  return NextResponse.json({ ok: true, ...res });
}

// Remove a member or a pending invitation (any admin).
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { userId?: string; pendingId?: string };
  if (body.userId) await ctx.admin.from("org_members").delete().eq("org_id", id).eq("user_id", body.userId);
  else if (body.pendingId) await ctx.admin.from("org_pending_members").delete().eq("org_id", id).eq("id", body.pendingId);
  else return NextResponse.json({ error: "Nothing to remove." }, { status: 400 });
  await logAdminAction(ctx.admin, { adminId: ctx.user.id, action: "org_member_remove", details: { org_id: id, ...body } });
  return NextResponse.json({ ok: true });
}
