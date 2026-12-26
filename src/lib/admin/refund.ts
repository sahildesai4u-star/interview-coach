import "server-only";
import type { Ctx } from "@/lib/admin";
import { logAdminAction } from "@/lib/admin";
import { PACKS, WEEK_PASS, type PackId } from "@/lib/config";
import { PRACTICE } from "@/lib/practice/flag";
import { fulfil } from "@/lib/payments";
import { Refuse } from "./refuse";

type Admin = Ctx["admin"];
type Payment = { id: string; user_id: string; interview_id: string | null; cv_build_id: string | null; certificate_id: string | null; amount_inr: number; status: string; purpose: string; provider_order_id: string | null; provider_payment_id: string | null; created_at: string };

export const PURPOSE: Record<string, string> = { unlock: "Interview report", week_pass: "Interview Week Pass", tl_kit: "Team Leader kit", pack_audio5: "5 Audio interviews", pack_video5: "5 Video interviews", verified: "Verified certificate", cv_build: "CV rewrite", ats_check: "Extra ATS check", english_test: "Extra English test" };

async function razorpay(path: string, init?: { method: string; body: unknown }) {
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) throw new Refuse("Razorpay's keys aren't set here, so no money can move.");
  const r = await fetch(`https://api.razorpay.com/v1${path}`, { method: init?.method || "GET", signal: AbortSignal.timeout(20_000), headers: { "content-type": "application/json", authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}` }, body: init ? JSON.stringify(init.body) : undefined });
  return { ok: r.ok, body: (await r.json().catch(() => ({}))) as Record<string, unknown> & { error?: { description?: string } } };
}
const one = async (admin: Admin, id: string) => {
  const { data } = await admin.from("payments").select("*").eq("id", id).maybeSingle();
  if (!data) throw new Refuse("This payment wasn't found.");
  return data as Payment;
};

/** Takes back what the payment bought, as far as it hasn't been used. */
async function takeBack(admin: Admin, p: Payment) {
  const less = async (col: string, by: number, more: Record<string, unknown> = {}) => {
    const { data } = await admin.from("profiles").select(col).eq("id", p.user_id).maybeSingle();
    const had = Number((data as unknown as Record<string, number> | null)?.[col] || 0);
    if (had > 0) await admin.from("profiles").update({ [col]: Math.max(0, had - by), ...more }).eq("id", p.user_id).eq(col, had);
  };
  if (p.purpose === "unlock" && p.interview_id) await admin.from("interviews").update({ paid: false }).eq("id", p.interview_id).eq("user_id", p.user_id);
  else if (p.purpose === "verified" && p.certificate_id) await admin.from("certificates").update({ paid: false }).eq("id", p.certificate_id).eq("user_id", p.user_id);
  else if (p.purpose === "cv_build" && p.cv_build_id) await admin.from("cv_builds").update({ paid: false }).eq("id", p.cv_build_id).eq("user_id", p.user_id);
  else if (p.purpose === "ats_check") await less("ats_credits", 1);
  else if (p.purpose === "english_test") await less("english_credits", 1);
  else if (p.purpose === "week_pass") { await less("pass_reports", WEEK_PASS.reports, { pass_until: new Date().toISOString() }); await less("cv_credits", WEEK_PASS.cvRewrites); await less("english_credits", WEEK_PASS.englishTests); }
  else if (p.purpose in PACKS) { const k = PACKS[p.purpose as PackId]; await less(`credits_${k.mode}`, k.count); }
  // The kit needs nothing: only a payment that still reads "paid" can download it.
}

/** Sends the whole amount back through Razorpay. The unique line in `refunds` is written first, so two presses can't pay twice. */
export async function refund(ctx: Ctx, id: string, reason: string, back: boolean) {
  const { admin, user } = ctx, p = await one(admin, id);
  if (p.status !== "paid" || !p.provider_payment_id) throw new Refuse(p.status === "refunded" ? "This payment was already refunded." : "Only a payment that went through can be refunded.");
  const { data: line, error } = await admin.from("refunds").insert({ payment_id: p.id, user_id: p.user_id, amount_inr: p.amount_inr, reason, status: "sending", by_email: user.email || null }).select("id").single();
  if (error || !line) throw new Refuse("A refund for this payment is already on its way.");
  // Money going back for something that never arrived: nobody may deliver it from now on, and there is nothing to take away.
  const missing = await claim(admin, id, "refunded");
  const failed = async () => { await admin.from("refunds").update({ status: "failed" }).eq("id", line.id); await missing?.giveBack(); };
  let ref = `practice_${Date.now()}`;
  if (!PRACTICE) {
    let r: Awaited<ReturnType<typeof razorpay>>;
    try { r = await razorpay(`/payments/${encodeURIComponent(p.provider_payment_id)}/refund`, { method: "POST", body: { amount: p.amount_inr * 100, speed: "normal", receipt: line.id, notes: { reason: reason.slice(0, 200) } } }); }
    catch (e) {
      if (e instanceof Refuse) { await failed(); throw e; }
      // No answer doesn't mean no refund. The line stays "sending", which blocks a second try until someone has looked.
      throw new Refuse("Razorpay didn't answer. The refund may still have gone through, so please check it in Razorpay before trying again.");
    }
    if (!r.ok) { await failed(); throw new Refuse(`Razorpay said no: ${r.body.error?.description || "no reason given"}`); }
    ref = String(r.body.id || "");
  }
  await admin.from("refunds").update({ status: "sent", provider_refund_id: ref }).eq("id", line.id);
  await admin.from("payments").update({ status: "refunded" }).eq("id", p.id);
  if (missing) await settled(admin, p, user.email); else if (back) await takeBack(admin, p);
  const { data: who } = await admin.from("profiles").select("email").eq("id", p.user_id).maybeSingle();
  await logAdminAction(admin, { adminId: user.id, action: "refund", targetUser: p.user_id, targetEmail: who?.email, details: { payment_id: p.id, amount_inr: p.amount_inr, purpose: p.purpose, reason, taken_back: back && !missing } });
  return p;
}

/** Payments that were taken but whose delivery failed, and that nobody has finished yet. */
export async function stuckPayments(admin: Admin) {
  const { data } = await admin.from("admin_actions").select("id, details, created_at, target_user").eq("action", "payment_delivery_failed").is("details->>done", null).order("created_at", { ascending: false }).limit(50);
  return (data || []).map((a) => ({ action: a.id as string, payment: String((a.details as { payment_id?: string } | null)?.payment_id || ""), at: a.created_at as string }));
}
/** Takes the line of a stuck payment, so that only one person can deliver or refund it. Null when there is none, or somebody was faster. */
async function claim(admin: Admin, payment: string, by: string) {
  const line = (await stuckPayments(admin)).find((x) => x.payment === payment); if (!line) return null;
  const { data: was } = await admin.from("admin_actions").select("details").eq("id", line.action).single();
  const { data: mine } = await admin.from("admin_actions").update({ details: { ...(was?.details as object), done: by } }).eq("id", line.action).is("details->>done", null).select("id");
  return mine?.length ? { giveBack: async () => { await admin.from("admin_actions").update({ details: was?.details }).eq("id", line.action); } } : null;
}
/** The problem that the failed delivery left on the Health page is over. */
const settled = (admin: Admin, p: Payment, by?: string | null) => admin.from("app_errors").update({ status: "fixed", fixed_at: new Date().toISOString(), fixed_by: by || null }).in("key", [`delivery:${p.id}`, `delivery:${p.purpose}`]);
/** Runs the delivery of a stuck payment once more. */
export async function deliverAgain(ctx: Ctx, id: string) {
  const { admin, user } = ctx, p = await one(admin, id), mine = p.status === "paid" ? await claim(admin, id, user.email || "admin") : null;
  if (!mine) throw new Refuse("This payment isn't waiting for delivery any more.");
  try { await fulfil(admin, { userId: p.user_id, purpose: p.purpose, interviewId: p.interview_id, cvBuildId: p.cv_build_id, certificateId: p.certificate_id }); }
  catch (e) { await mine.giveBack(); throw new Refuse(`It failed again: ${(e as Error).message}`); }
  await settled(admin, p, user.email);
  const { data: who } = await admin.from("profiles").select("email").eq("id", p.user_id).maybeSingle();
  await logAdminAction(admin, { adminId: user.id, action: "payment_delivered", targetUser: p.user_id, targetEmail: who?.email, details: { payment_id: p.id, purpose: p.purpose } });
  return p;
}
/** For an order that never turned into "paid" here: asks Razorpay whether money came in after all. */
export async function askRazorpay(ctx: Ctx, id: string): Promise<string> {
  const { admin, user } = ctx, p = await one(admin, id);
  if (p.status !== "created" || !p.provider_order_id) throw new Refuse("Only an unfinished payment can be checked.");
  if (PRACTICE) return "Razorpay would be asked here. In this practice copy nothing was paid.";
  const r = await razorpay(`/orders/${encodeURIComponent(p.provider_order_id)}/payments`);
  if (!r.ok) throw new Refuse(`Razorpay said: ${r.body.error?.description || "no answer"}`);
  const paid = ((r.body.items || []) as { id: string; status: string; amount: number }[]).find((x) => x.status === "captured");
  if (!paid) return "Razorpay has no completed payment for this order. Nothing was charged.";
  if (paid.amount !== p.amount_inr * 100) throw new Refuse(`Razorpay has ₹${paid.amount / 100} for this order, not ₹${p.amount_inr}. Please look at it in Razorpay.`);
  const { data: now } = await admin.from("payments").update({ status: "paid", provider_payment_id: paid.id }).eq("id", p.id).eq("status", "created").select("id");
  if (!now?.length) return "It was delivered a moment ago.";
  await fulfil(admin, { userId: p.user_id, purpose: p.purpose, interviewId: p.interview_id, cvBuildId: p.cv_build_id, certificateId: p.certificate_id });
  await logAdminAction(admin, { adminId: user.id, action: "payment_found", targetUser: p.user_id, details: { payment_id: p.id, amount_inr: p.amount_inr } });
  return `Found it. ₹${p.amount_inr} had been paid, and the purchase is now delivered.`;
}
