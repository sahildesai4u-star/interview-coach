import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { ROLE_DEFAULT_DAYS, ROLE_MAX_DAYS } from "@/lib/config";

type Admin = ReturnType<typeof createAdminClient>;
type RoleDates = { created_at: string; ends_at: string | null; closed_at?: string | null; cvs_deleted_at?: string | null };

const DAY = 86400000;

/** Is the job posting still open for new screening, invites and tests? */
export function roleOpen(role: RoleDates) {
  if (role.closed_at || role.cvs_deleted_at) return false;
  return !role.ends_at || new Date(role.ends_at).getTime() > Date.now();
}

/** Latest end date a posting may have: ROLE_MAX_DAYS after it was created. */
export function latestEnd(createdAt: string | Date) {
  return new Date(new Date(createdAt).getTime() + ROLE_MAX_DAYS * DAY);
}

/**
 * Turns a YYYY-MM-DD from the form into the end of that day in India, checked against the 45-day limit.
 * Returns an error message or the timestamp. With no date, the default is 30 days from creation.
 */
export function parseEndDate(input: unknown, createdAt: string | Date = new Date()): { error: string } | { endsAt: string } {
  const created = new Date(createdAt);
  if (input === undefined || input === null || input === "") {
    return { endsAt: new Date(created.getTime() + ROLE_DEFAULT_DAYS * DAY).toISOString() };
  }
  const v = String(input);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return { error: "Pick an end date for the job posting." };
  const end = new Date(`${v}T23:59:59+05:30`);
  if (Number.isNaN(end.getTime())) return { error: "Pick a valid end date." };
  if (end.getTime() <= Date.now()) return { error: "The end date must be in the future." };
  if (end.getTime() > latestEnd(created).getTime() + DAY) return { error: `A job posting can run for up to ${ROLE_MAX_DAYS} days.` };
  return { endsAt: end.toISOString() };
}

/**
 * Closes a posting and deletes its candidates' CVs: the stored files and the CV text. Scores, summaries and
 * interview reports stay. Open invitations for the posting expire. Safe to run more than once.
 */
export async function closeRoleAndDeleteCvs(admin: Admin, roleId: string) {
  const { data: screens } = await admin.from("cv_screens").select("id, storage_path").eq("org_role_id", roleId);
  const paths = (screens || []).map((s) => s.storage_path).filter(Boolean) as string[];
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await admin.storage.from("org-cvs").remove(paths.slice(i, i + 100));
    if (error) return { ok: false, error: error.message };
  }
  const now = new Date().toISOString();
  const { error: scrErr } = await admin.from("cv_screens").update({ storage_path: null, cv_text: null }).eq("org_role_id", roleId);
  if (scrErr) return { ok: false, error: scrErr.message };
  await admin.from("candidate_invites").update({ expires_at: now }).eq("org_role_id", roleId).is("interview_id", null).gt("expires_at", now);
  await admin.from("org_roles").update({ closed_at: now, cvs_deleted_at: now }).eq("id", roleId);
  return { ok: true, files: paths.length };
}

/** Daily job: close every posting whose end date has passed and delete its CVs. */
export async function closeEndedRoles(admin: Admin) {
  const { data: roles } = await admin.from("org_roles").select("id").is("cvs_deleted_at", null).lte("ends_at", new Date().toISOString()).limit(200);
  let closed = 0;
  for (const r of roles || []) {
    const res = await closeRoleAndDeleteCvs(admin, r.id);
    if (res.ok) closed += 1;
    else console.error("Closing role failed", r.id, res.error);
  }
  return closed;
}
