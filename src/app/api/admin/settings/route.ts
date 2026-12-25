import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { requireSuperAdmin, logAdminAction } from "@/lib/admin";

// Turn the launch offer on (pct % off for N days) or off.
export async function POST(request: Request) {
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Only a super admin can change offers." }, { status: 403 });
  const { admin, user } = ctx;
  const body = (await request.json().catch(() => ({}))) as { action: "start" | "stop"; pct?: number; days?: number };

  let value: { pct: number; ends_at: string | null };
  if (body.action === "start") {
    const pct = Math.max(5, Math.min(90, Math.round(Number(body.pct) || 50)));
    const days = Math.max(1, Math.min(90, Math.round(Number(body.days) || 30)));
    // End at 11:59 pm IST on the last day.
    const lastDay = new Date(Date.now() + days * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
    const endsAt = new Date(`${lastDay}T23:59:00+05:30`);
    value = { pct, ends_at: endsAt.toISOString() };
  } else {
    value = { pct: 50, ends_at: null };
  }

  const { error } = await admin.from("app_settings").upsert({ key: "launch_offer", value, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: "Couldn't save." }, { status: 500 });
  revalidateTag("prices");
  await logAdminAction(admin, { adminId: user.id, action: body.action === "start" ? "offer_start" : "offer_stop", details: value });
  return NextResponse.json({ ok: true });
}
