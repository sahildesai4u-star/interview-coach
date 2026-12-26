import { unlockPrice } from "@/lib/first-report";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadOwnInterview } from "@/lib/interviews";
import { PACKS, TL_KIT, type PackId } from "@/lib/config";
import { fulfil } from "@/lib/payments";
import { getPrices } from "@/lib/pricing";
import { hasBoughtKit } from "@/lib/kit";
import { isOn } from "@/lib/switches";

// Creates a Razorpay order — either to unlock one report, or to buy a pack of interviews.
// If Razorpay isn't configured and DEV_FREE_UNLOCK=true, the purchase completes for free (testing only).
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { interviewId?: string; pack?: PackId; cvBuildId?: string; atsCheck?: boolean; englishTest?: boolean; weekPass?: boolean; certificateId?: string; tlKit?: boolean };
  const admin = createAdminClient();

  let amountInr: number;
  let purpose: string;
  let interviewId: string | null = null;
  let cvBuildId: string | null = null;
  let description: string;

  let certificateId: string | null = null;
  if (body.weekPass) {
    amountInr = (await getPrices()).weekPass;
    purpose = "week_pass";
    description = "Interview Week Pass";
  } else if (body.tlKit) {
    if (await hasBoughtKit(user.id)) return NextResponse.json({ alreadyPaid: true });
    if (!(await isOn("kit_sales"))) return NextResponse.json({ error: "The kit isn't on sale yet." }, { status: 403 });
    amountInr = (await getPrices()).kit;
    purpose = TL_KIT.purpose;
    description = "Team Leader Interview Kit";
  } else if (body.certificateId) {
    const { data: cert } = await admin.from("certificates").select("id, user_id, paid").eq("id", body.certificateId).maybeSingle();
    if (!cert || cert.user_id !== user.id) return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
    if (cert.paid) return NextResponse.json({ alreadyPaid: true });
    amountInr = (await getPrices()).verified;
    purpose = "verified";
    certificateId = cert.id;
    description = "Proveo Verified certificate";
  } else if (body.englishTest) {
    amountInr = (await getPrices()).englishTest.price;
    purpose = "english_test";
    description = "One spoken English test";
  } else if (body.atsCheck) {
    amountInr = (await getPrices()).atsCheck.price;
    purpose = "ats_check";
    description = "One extra ATS check";
  } else if (body.pack) {
    const pack = PACKS[body.pack];
    if (!pack) return NextResponse.json({ error: "Unknown pack." }, { status: 400 });
    amountInr = (await getPrices()).packs[body.pack].price;
    purpose = body.pack;
    description = pack.label;
  } else if (body.cvBuildId) {
    const { data: build } = await admin.from("cv_builds").select("id, user_id, paid, price_inr").eq("id", body.cvBuildId).maybeSingle();
    if (!build || build.user_id !== user.id) return NextResponse.json({ error: "CV not found." }, { status: 404 });
    if (build.paid) return NextResponse.json({ alreadyPaid: true });
    amountInr = build.price_inr;
    purpose = "cv_build";
    cvBuildId = build.id;
    description = "ATS-friendly CV";
  } else if (body.interviewId) {
    const { interview } = await loadOwnInterview(body.interviewId, user.id);
    if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
    if (interview.paid || interview.price_inr === 0) return NextResponse.json({ alreadyPaid: true });
    if (interview.status !== "completed") return NextResponse.json({ error: "Finish the interview first." }, { status: 400 });
    amountInr = await unlockPrice(user.id, interview.price_inr, interview.id);
    purpose = "unlock";
    interviewId = interview.id;
    description = "Full interview report";
  } else {
    return NextResponse.json({ error: "Nothing to pay for." }, { status: 400 });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    if (process.env.DEV_FREE_UNLOCK === "true" && process.env.NODE_ENV === "development" && !process.env.VERCEL) {
      await fulfil(admin, { userId: user.id, purpose, interviewId, cvBuildId, certificateId });
      return NextResponse.json({ alreadyPaid: true, devUnlock: true });
    }
    return NextResponse.json({ error: "Payments are being set up. Please try again soon." }, { status: 503 });
  }

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
    },
    body: JSON.stringify({
      amount: amountInr * 100,
      currency: "INR",
      receipt: `${purpose}_${Date.now()}`.slice(0, 40),
      notes: { user_id: user.id, purpose, interview_id: interviewId || "", cv_build_id: cvBuildId || "" },
    }),
  });
  if (!res.ok) {
    console.error("Razorpay order failed", res.status, await res.text());
    return NextResponse.json({ error: "Couldn't start the payment. Please try again." }, { status: 502 });
  }
  const order = (await res.json()) as { id: string; amount: number };

  const { error: saveError } = await admin.from("payments").insert({
    user_id: user.id,
    interview_id: interviewId,
    provider_order_id: order.id,
    amount_inr: amountInr,
    purpose,
    cv_build_id: cvBuildId,
    certificate_id: certificateId,
  });
  // Without this record a payment could never be matched to its buyer, so don't open the payment window.
  if (saveError) {
    console.error("Couldn't save the order", saveError.message);
    return NextResponse.json({ error: "Couldn't start the payment. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ keyId, orderId: order.id, amount: order.amount, currency: "INR", email: user.email, description });
}
