import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";

// Creates a Razorpay order for unlocking a report.
// If Razorpay isn't configured and DEV_FREE_UNLOCK=true, the report is unlocked for testing.
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const { interviewId } = (await request.json()) as { interviewId: string };
  const { admin, interview } = await loadOwnInterview(interviewId, user.id);
  if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  if (interview.paid || interview.price_inr === 0) return NextResponse.json({ alreadyPaid: true });
  if (interview.status !== "completed") {
    return NextResponse.json({ error: "Finish the interview first." }, { status: 400 });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    if (process.env.DEV_FREE_UNLOCK === "true") {
      await admin.from("interviews").update({ paid: true }).eq("id", interviewId);
      return NextResponse.json({ alreadyPaid: true, devUnlock: true });
    }
    return NextResponse.json({ error: "Payments are not set up yet." }, { status: 503 });
  }

  const amountPaise = interview.price_inr * 100;
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: `int_${interviewId.slice(0, 30)}`,
      notes: { interview_id: interviewId, user_id: user.id },
    }),
  });
  if (!res.ok) {
    console.error("Razorpay order failed", await res.text());
    return NextResponse.json({ error: "Couldn't start the payment. Please try again." }, { status: 502 });
  }
  const order = (await res.json()) as { id: string; amount: number };

  await admin.from("payments").insert({
    user_id: user.id,
    interview_id: interviewId,
    provider_order_id: order.id,
    amount_inr: interview.price_inr,
  });

  return NextResponse.json({
    keyId,
    orderId: order.id,
    amount: order.amount,
    currency: "INR",
    email: user.email,
  });
}
