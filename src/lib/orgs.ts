import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { sendInviteEmail } from "@/lib/invite-mail";

type Admin = ReturnType<typeof createAdminClient>;

export function slugify(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "org";
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Plan defaults for included amounts (admins can override them afterwards). */
export function planAllowance(plan: OrgPlan) {
  const p = ORG_PLANS[plan];
  return { included_interviews: p.interviews, included_screens: p.screens };
}

/**
 * Adds a member by email. Existing accounts join immediately; anyone else is saved as pending, joins on first
 * sign-in, and gets an invitation email. Admin accounts are never added (they use the admin view).
 */
export async function addMemberByEmail(admin: Admin, input: { orgId: string; orgName: string; email: string; role: "owner" | "recruiter"; origin: string }) {
  const email = input.email.trim().toLowerCase();
  const { data: profile } = await admin.from("profiles").select("id, is_admin").eq("email", email).maybeSingle();
  if (profile?.is_admin) return { status: "admin" as const };
  if (profile) {
    const { error } = await admin.from("org_members").upsert({ org_id: input.orgId, user_id: profile.id, role: input.role }, { onConflict: "org_id,user_id" });
    return { status: error ? ("failed" as const) : ("added" as const) };
  }
  await admin.from("org_pending_members").upsert({ org_id: input.orgId, email, role: input.role }, { onConflict: "org_id,email" });
  const mail = await sendInviteEmail({ email, org: input.orgName, note: "to join their hiring workspace", path: "/employers", origin: input.origin });
  return { status: "pending" as const, mail };
}
