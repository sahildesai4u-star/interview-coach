import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireOwner } from "@/lib/employers";
import { logAdminAction } from "@/lib/admin";

// Confirms the owner approved autopay in Razorpay's window (signature over payment id + subscription id).
export async function POST(request: Request) {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  const body = (await request.json().catch(() => ({}))) as { razorpay_payment_id?: string; razorpay_subscription_id?: string; razorpay_signature?: string };
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return NextResponse.json({ error: "Payments are not set up." }, { status: 503 });
  const expected = crypto.createHmac("sha256", secret).update(`${body.razorpay_payment_id}|${body.razorpay_subscription_id}`).digest("hex");
  const sig = String(body.razorpay_signature || "");
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
    return NextResponse.json({ error: "Autopay could not be verified." }, { status: 400 });
  }
  const { data: org } = await g.admin.from("organizations").select("id, autopay_ref").eq("id", g.org.id).single();
  if (!org || org.autopay_ref !== body.razorpay_subscription_id) return NextResponse.json({ error: "That autopay request doesn't match this workspace." }, { status: 400 });
  await g.admin.from("organizations").update({ autopay: true }).eq("id", g.org.id);
  await logAdminAction(g.admin, { adminId: null, action: "org_autopay_on", details: { org_id: g.org.id, subscription: body.razorpay_subscription_id } });
  return NextResponse.json({ ok: true });
}
