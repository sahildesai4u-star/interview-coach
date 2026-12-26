import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

/**
 * Deletes one person's account and personal data (India's DPDP Act: right to erasure): stored CVs, tests, CV Studio data
 * and the sign-in itself. The profile, interviews, reports, payments and tickets go with it through the database.
 * Returns words when it can't be done, or null when it is done.
 */
export async function removeAccount(admin: ReturnType<typeof createAdminClient>, userId: string, email: string): Promise<string | null> {
  const { data: files } = await admin.storage.from("cvs").list(userId, { limit: 1000 });
  if (files?.length) await admin.storage.from("cvs").remove(files.map((f) => `${userId}/${f.name}`));
  // Rows that are not removed by the cascade, or that hold the email address.
  await admin.from("assessments").delete().eq("user_id", userId);
  if (email) await admin.from("assessments").delete().eq("email", email);
  await admin.from("cv_build_results").delete().eq("user_id", userId);
  await admin.from("cv_builds").delete().eq("user_id", userId);
  await admin.from("ats_checks").delete().eq("user_id", userId);
  await admin.from("org_members").delete().eq("user_id", userId);
  if (email) await admin.from("org_pending_members").delete().eq("email", email);
  if (email) await admin.from("email_log").delete().eq("to_email", email);
  await admin.from("admin_notes").delete().eq("about", `person:${userId}`);
  await admin.from("admin_actions").update({ target_email: null }).eq("target_user", userId);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) { console.error("Account deletion failed", error.message); return "The account couldn't be deleted. Please try again."; }
  return null;
}
