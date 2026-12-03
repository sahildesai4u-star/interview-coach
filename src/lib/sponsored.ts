import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Question } from "@/lib/claude";

export type InviteBundle = {
  invite: { id: string; token: string; email: string | null; expires_at: string; consent_at: string | null; interview_id: string | null; cv_screen_id: string; org_role_id: string; mode: "audio" | "video" | null; direct: boolean };
  role: { id: string; title: string; org_id: string; interview_mode: "video" | "audio"; question_mode: "random" | "fixed"; questions: Question[]; jd_text: string | null; questions_locked: boolean };
  org: { id: string; name: string; status: string };
  screen: { id: string; cv_text: string | null; status: string; candidate_name: string | null };
  interview: { id: string; status: string; user_id: string } | null;
};

/** Loads an invitation by its secret token, with everything the invite page needs. Server only. */
export async function loadInvite(token: string): Promise<InviteBundle | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const admin = createAdminClient();
  const { data: invite } = await admin
    .from("candidate_invites")
    .select("id, token, email, expires_at, consent_at, interview_id, cv_screen_id, org_role_id, mode, direct")
    .eq("token", token)
    .maybeSingle();
  if (!invite) return null;
  const [{ data: role }, { data: screen }] = await Promise.all([
    admin.from("org_roles").select("id, title, org_id, interview_mode, question_mode, questions, jd_text, questions_locked, created_at, ends_at, closed_at, cvs_deleted_at").eq("id", invite.org_role_id).single(),
    admin.from("cv_screens").select("id, cv_text, status, candidate_name").eq("id", invite.cv_screen_id).single(),
  ]);
  if (!role || !screen) return null;
  const { data: org } = await admin.from("organizations").select("id, name, status").eq("id", role.org_id).single();
  if (!org) return null;
  const interview = invite.interview_id
    ? (await admin.from("interviews").select("id, status, user_id").eq("id", invite.interview_id).maybeSingle()).data
    : null;
  return { invite, role: role as InviteBundle["role"], org, screen, interview: interview || null };
}

/** "s***@gmail.com" — enough for the candidate to recognise the address without exposing it. */
export function maskEmail(email: string | null) {
  if (!email) return "the invited email address";
  const [user, domain] = email.split("@");
  return `${user.slice(0, 1)}${"*".repeat(Math.max(2, Math.min(6, user.length - 1)))}@${domain}`;
}
