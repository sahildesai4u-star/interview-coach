import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { PACKS, WEEK_PASS, type PackId } from "@/lib/config";

/** Delivers a purchase: unlocks a report or adds pack credits. */
export async function fulfil(
  admin: ReturnType<typeof createAdminClient>,
  { userId, purpose, interviewId, cvBuildId = null, certificateId = null }: { userId: string; purpose: string; interviewId: string | null; cvBuildId?: string | null; certificateId?: string | null },
) {
  if (purpose === "week_pass") {
    await admin.rpc("add_pass", { p_user: userId, p_days: WEEK_PASS.days, p_reports: WEEK_PASS.reports });
    await admin.rpc("add_cv_credit", { p_user: userId, p_n: WEEK_PASS.cvRewrites });
    await admin.rpc("add_english_credit", { p_user: userId, p_n: WEEK_PASS.englishTests });
  } else if (purpose === "verified" && certificateId) {
    await admin.from("certificates").update({ paid: true }).eq("id", certificateId).eq("user_id", userId);
  } else if (purpose === "english_test") {
    await admin.rpc("add_english_credit", { p_user: userId, p_n: 1 });
  } else if (purpose === "ats_check") {
    await admin.rpc("add_ats_credit", { p_user: userId, p_n: 1 });
  } else if (purpose === "cv_build" && cvBuildId) {
    await admin.from("cv_builds").update({ paid: true }).eq("id", cvBuildId).eq("user_id", userId);
  } else if (purpose === "unlock" && interviewId) {
    await admin.from("interviews").update({ paid: true }).eq("id", interviewId).eq("user_id", userId);
  } else if (purpose in PACKS) {
    const pack = PACKS[purpose as PackId];
    await admin.rpc("add_credits", { p_user: userId, p_mode: pack.mode, p_n: pack.count });
  }
}
