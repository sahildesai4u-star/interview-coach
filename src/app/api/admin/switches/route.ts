import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { requireSuperAdmin, logAdminAction } from "@/lib/admin";
import { FEATURE_SWITCHES, type SwitchId } from "@/lib/config";

// Super admins: turn a feature on or off immediately.
export async function POST(request: Request) {
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Only a super admin can change switches." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { id?: string; on?: boolean };
  if (!body.id || !(body.id in FEATURE_SWITCHES) || typeof body.on !== "boolean") return NextResponse.json({ error: "Unknown switch." }, { status: 400 });
  const { data } = await ctx.admin.from("app_settings").select("value").eq("key", "switches").maybeSingle();
  const value = { ...((data?.value as Record<string, boolean>) || {}), [body.id as SwitchId]: body.on };
  const { error } = await ctx.admin.from("app_settings").upsert({ key: "switches", value, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: "Couldn't save." }, { status: 500 });
  revalidateTag("switches");
  await logAdminAction(ctx.admin, { adminId: ctx.user.id, action: body.on ? "switch_on" : "switch_off", details: { id: body.id } });
  return NextResponse.json({ ok: true });
}
