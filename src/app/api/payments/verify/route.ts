import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fulfilOrFlag } from "@/lib/payments";

// Confirms a Razorpay payment using its signature, then delivers what was bought (once).
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  };
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return NextResponse.json({ error: "Payments are not set up." }, { status: 503 });

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
    .digest("hex");
  const sigOk =
    typeof body.razorpay_signature === "string" &&
    expected.length === body.razorpay_signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(body.razorpay_signature));
  if (!sigOk) return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });

  const admin = createAdminClient();
  // Mark paid only if still "created" — makes delivery happen exactly once.
  const { data: payment, error } = await admin
    .from("payments")
    .update({ status: "paid", provider_payment_id: body.razorpay_payment_id })
    .eq("provider_order_id", body.razorpay_order_id)
    .eq("user_id", user.id)
    .eq("status", "created")
    .select("*")
    .maybeSingle();
  // Don't say "done" when nothing was recorded. Razorpay's own message to our webhook still delivers the purchase.
  if (error) {
    console.error("Recording the payment failed", error.message);
    return NextResponse.json({ error: "Payment received. We're still confirming it, so please refresh in a minute." }, { status: 503 });
  }

  if (payment) {
    const ok = await fulfilOrFlag(admin, payment);
    if (!ok) return NextResponse.json({ ok: true, pending: true, message: "Payment received. We're finishing your purchase; it will appear shortly, and our team has been alerted." });
  }
  return NextResponse.json({ ok: true });
}
