import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireOwner } from "@/lib/employers";
import { deliverOrgPayment } from "@/lib/org-payment-delivery";

// Confirms an employer plan payment with Razorpay's signature, then starts the new month exactly once.
export async function POST(request: Request) {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  const body = (await request.json().catch(() => ({}))) as { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string };
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return NextResponse.json({ error: "Payments are not set up." }, { status: 503 });
  const expected = crypto.createHmac("sha256", secret).update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`).digest("hex");
  const sig = String(body.razorpay_signature || "");
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
    return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
  }

  // Only the first verification of a "created" payment for THIS organization delivers anything.
  try {
    await deliverOrgPayment(g.admin, { orderId: String(body.razorpay_order_id || ""), paymentId: String(body.razorpay_payment_id || ""), orgId: g.org.id, source: "checkout" });
  } catch (e) {
    console.error("Employer payment verification failed", (e as Error).message);
    return NextResponse.json({ error: "Payment received. We're still confirming it, so please refresh in a minute." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
