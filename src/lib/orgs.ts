import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { sendInviteEmail } from "@/lib/invite-mail";

type Admin = ReturnType<typeof createAdminClient>;

export function slugify(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "org";
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

/** When a trial ends: its period_end (14-day self-serve trials), or 30 days after it started (older trials). */
export function trialEndsAt(org: { period_start: string; period_end?: string | null }) {
  return org.period_end ? new Date(org.period_end) : new Date(new Date(org.period_start).getTime() + 30 * 86400000);
}
export const TRIAL_DAYS = 14;

/** Plan defaults for included amounts (admins can override them afterwards). */
export function planAllowance(plan: OrgPlan) {
  const p = ORG_PLANS[plan];
  return { included_interviews: p.interviews, included_screens: p.screens, included_tests: p.tests };
}

/** How many HR logins a workspace may have and how many it uses (members plus pending invitations). */
export async function seatInfo(admin: Admin, orgId: string, plan: string) {
  const [{ count: members }, { count: pending }, { data: bill }] = await Promise.all([
    admin.from("org_members").select("id", { count: "exact", head: true }).eq("org_id", orgId),
    admin.from("org_pending_members").select("id", { count: "exact", head: true }).eq("org_id", orgId),
    admin.from("org_billing_admin").select("seats_override").eq("org_id", orgId).maybeSingle(),
  ]);
  const limit = bill?.seats_override ?? ORG_PLANS[plan as OrgPlan]?.seats ?? 1;
  return { limit, used: (members || 0) + (pending || 0) };
}

/**
 * Adds a member by email. Existing accounts join immediately; anyone else is saved as pending, joins on first
 * sign-in, and gets an invitation email. Admin accounts are never added (they use the admin view).
 */
/**
 * Adds someone to a workspace by email. When an employer does it (direct = false), the person is always invited
 * (pending) and only joins when they open the invitation, even if they already have a Proveo account, so nobody
 * is moved into a workspace without agreeing, and the reply never reveals whether an account exists.
 * Our admins (direct = true) can add existing accounts straight away.
 */
export async function addMemberByEmail(admin: Admin, input: { orgId: string; orgName: string; email: string; role: "owner" | "recruiter"; origin: string; direct?: boolean }) {
  const email = input.email.trim().toLowerCase();
  const { data: orgRow } = await admin.from("organizations").select("plan").eq("id", input.orgId).maybeSingle();
  const seats = await seatInfo(admin, input.orgId, orgRow?.plan || "trial");
  const { data: already } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  const alreadyIn = already ? Boolean((await admin.from("org_members").select("id").eq("org_id", input.orgId).eq("user_id", already.id).maybeSingle()).data) : false;
  if (!alreadyIn && seats.used >= seats.limit) return { status: "seat_limit" as const, limit: seats.limit };
  const { data: profile } = await admin.from("profiles").select("id, is_admin").eq("email", email).maybeSingle();
  if (profile?.is_admin) return input.direct ? { status: "admin" as const } : { status: "pending" as const, mail: null };
  if (alreadyIn) return { status: "pending" as const, mail: null };
  if (profile && input.direct) {
    const { error } = await admin.from("org_members").upsert({ org_id: input.orgId, user_id: profile.id, role: input.role }, { onConflict: "org_id,user_id" });
    return { status: error ? ("failed" as const) : ("added" as const) };
  }
  await admin.from("org_pending_members").upsert({ org_id: input.orgId, email, role: input.role }, { onConflict: "org_id,email" });
  const mail = await sendInviteEmail({ email, org: input.orgName, note: "to join their hiring workspace", path: "/employers", origin: input.origin });
  return { status: "pending" as const, mail };
}
