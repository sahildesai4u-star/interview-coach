import { NextResponse } from "next/server";
import { requireSuperAdmin, logAdminAction } from "@/lib/admin";

// Super admins: make an existing account an admin (or change its level), or remove admin access.
export async function POST(request: Request) {
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Only a super admin can manage the team." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { email?: string; level?: string };
  const email = String(body.email || "").trim().toLowerCase();
  const level = body.level === "super" ? "super" : "support";
  const { data: p } = await ctx.admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (!p) return NextResponse.json({ error: "No account with that email. Ask them to sign in to Interviewly once first." }, { status: 404 });
  // Admins don't belong to employer organizations or take interviews.
  const { count } = await ctx.admin.from("org_members").select("id", { count: "exact", head: true }).eq("user_id", p.id);
  if ((count || 0) > 0) return NextResponse.json({ error: "This account belongs to an employer workspace. Use a separate email for admin work." }, { status: 400 });
  const { error } = await ctx.admin.from("profiles").update({ is_admin: true, admin_level: level }).eq("id", p.id);
  if (error) return NextResponse.json({ error: "Couldn't save." }, { status: 500 });
  await logAdminAction(ctx.admin, { adminId: ctx.user.id, action: "admin_grant", targetUser: p.id, targetEmail: email, details: { level } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Only a super admin can manage the team." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { userId?: string };
  if (!body.userId) return NextResponse.json({ error: "Missing user." }, { status: 400 });
  if (body.userId === ctx.user.id) return NextResponse.json({ error: "You can't remove your own admin access." }, { status: 400 });
  const { error } = await ctx.admin.from("profiles").update({ is_admin: false, admin_level: null }).eq("id", body.userId);
  if (error) return NextResponse.json({ error: "Couldn't save." }, { status: 500 });
  await logAdminAction(ctx.admin, { adminId: ctx.user.id, action: "admin_revoke", targetUser: body.userId });
  return NextResponse.json({ ok: true });
}
