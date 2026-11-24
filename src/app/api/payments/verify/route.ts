import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Confirms a Razorpay payment using its signature, then unlocks the report.
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const body = (await request.json()) as {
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
    expected.length === body.razorpay_signature?.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(body.razorpay_signature));
  if (!sigOk) return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("payments")
    .select("*")
    .eq("provider_order_id", body.razorpay_order_id)
    .single();
  if (!payment || payment.user_id !== user.id) {
    return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  }

  await admin
    .from("payments")
    .update({ status: "paid", provider_payment_id: body.razorpay_payment_id })
    .eq("id", payment.id);
  if (payment.interview_id) {
    await admin.from("interviews").update({ paid: true }).eq("id", payment.interview_id);
  }
  return NextResponse.json({ ok: true });
}
