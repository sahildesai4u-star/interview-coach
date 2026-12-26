import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { PACKS, TL_KIT, WEEK_PASS, type PackId } from "@/lib/config";
import { emailKitLink } from "@/lib/kit";
import { noteError } from "@/lib/watch";

const must = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(`Delivery step failed: ${r.error.message}`);
};

/**
 * After a Week Pass or a pack is bought, use it straight away on reports that are already finished but still locked
 * (newest first), so a buyer who came from a locked report sees it unlocked.
 */
async function unlockLockedReports(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const { data: locked } = await admin
    .from("interviews")
    .select("id, mode")
    .eq("user_id", userId)
    .is("org_id", null)
    .eq("status", "completed")
    .eq("paid", false)
    .gt("price_inr", 0)
    .order("created_at", { ascending: false })
    .limit(5);
  for (const iv of locked || []) {
    const { data: used, error } = await admin.rpc("use_credit", { p_user: userId, p_mode: iv.mode });
    if (error || used !== true) break;
    const { error: upErr } = await admin.from("interviews").update({ paid: true }).eq("id", iv.id).eq("paid", false);
    if (upErr) {
      await admin.rpc("refund_credit", { p_user: userId, p_mode: iv.mode });
      break;
    }
  }
}

/** Delivers a purchase: unlocks a report or adds pack credits. Throws if any step fails, so the caller can retry. */
export async function fulfil(
  admin: ReturnType<typeof createAdminClient>,
  { userId, purpose, interviewId, cvBuildId = null, certificateId = null }: { userId: string; purpose: string; interviewId: string | null; cvBuildId?: string | null; certificateId?: string | null },
) {
  if (purpose === TL_KIT.purpose) {
    // The paid payment is itself the right to download (see lib/kit.ts), so there is nothing to add. The email is a courtesy.
    await emailKitLink(admin, userId);
  } else if (purpose === "week_pass") {
    must(await admin.rpc("add_pass", { p_user: userId, p_days: WEEK_PASS.days, p_reports: WEEK_PASS.reports }));
    must(await admin.rpc("add_cv_credit", { p_user: userId, p_n: WEEK_PASS.cvRewrites }));
    must(await admin.rpc("add_english_credit", { p_user: userId, p_n: WEEK_PASS.englishTests }));
    await unlockLockedReports(admin, userId);
  } else if (purpose === "verified" && certificateId) {
    must(await admin.from("certificates").update({ paid: true }).eq("id", certificateId).eq("user_id", userId));
  } else if (purpose === "english_test") {
    must(await admin.rpc("add_english_credit", { p_user: userId, p_n: 1 }));
  } else if (purpose === "ats_check") {
    must(await admin.rpc("add_ats_credit", { p_user: userId, p_n: 1 }));
  } else if (purpose === "cv_build" && cvBuildId) {
    must(await admin.from("cv_builds").update({ paid: true }).eq("id", cvBuildId).eq("user_id", userId));
  } else if (purpose === "unlock" && interviewId) {
    must(await admin.from("interviews").update({ paid: true }).eq("id", interviewId).eq("user_id", userId));
  } else if (purpose in PACKS) {
    const pack = PACKS[purpose as PackId];
    must(await admin.rpc("add_credits", { p_user: userId, p_mode: pack.mode, p_n: pack.count }));
    await unlockLockedReports(admin, userId);
  }
}


/**
 * Delivers a candidate payment that has just been marked paid. If a step fails, the failure is recorded in the admin
 * activity log and a support ticket is opened for the buyer, so the team can finish it by hand (re-running every step
 * automatically could double-add credits).
 */
export async function fulfilOrFlag(
  admin: ReturnType<typeof createAdminClient>,
  payment: { id: string; user_id: string; purpose: string; interview_id: string | null; cv_build_id: string | null; certificate_id: string | null; amount_inr: number; provider_payment_id?: string | null },
) {
  try {
    await fulfil(admin, { userId: payment.user_id, purpose: payment.purpose, interviewId: payment.interview_id, cvBuildId: payment.cv_build_id, certificateId: payment.certificate_id });
    return true;
  } catch (e) {
    console.error("Payment delivery failed", payment.id, (e as Error).message);
    noteError(`delivery:${payment.id}`, "A payment was taken but not delivered", `₹${payment.amount_inr} for ${payment.purpose}. ${(e as Error).message}`);
    await admin.from("admin_actions").insert({ admin_id: null, action: "payment_delivery_failed", target_user: payment.user_id, details: { payment_id: payment.id, purpose: payment.purpose, amount_inr: payment.amount_inr } }).then(() => null, () => null);
    const { data: t } = await admin
      .from("support_tickets")
      .insert({ user_id: payment.user_id, subject: "Payment received: finishing your purchase", category: "payment", status: "open" })
      .select("id")
      .single();
    if (t) await admin.from("ticket_messages").insert({ ticket_id: t.id, author_id: payment.user_id, is_admin: false, body: `Automatic note: payment ${payment.provider_payment_id || payment.id} (₹${payment.amount_inr}, ${payment.purpose}) was received but delivery did not complete. The team will finish it shortly.` });
    return false;
  }
}
