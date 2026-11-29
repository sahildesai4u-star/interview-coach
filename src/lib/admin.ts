import "server-only";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type AdminLevel = "super" | "support";

/** Returns the signed-in admin, or null if the user isn't an admin. */
export async function requireAdmin() {
  const { user } = await getUser();
  if (!user) return null;
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("is_admin, admin_level").eq("id", user.id).single();
  if (!data?.is_admin) return null;
  const level: AdminLevel = data.admin_level === "super" ? "super" : "support";
  return { user, admin, level };
}

/** Super admins only: team, plans and quotas, feature switches. */
export async function requireSuperAdmin() {
  const ctx = await requireAdmin();
  return ctx && ctx.level === "super" ? ctx : null;
}

/** True when the signed-in user is an admin (admins don't take interviews). */
export async function isAdminUser(userId: string) {
  const { data } = await createAdminClient().from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  return Boolean(data?.is_admin);
}

export async function logAdminAction(
  admin: ReturnType<typeof createAdminClient>,
  entry: { adminId: string | null; action: string; targetUser?: string | null; targetEmail?: string | null; details?: Record<string, unknown> },
) {
  await admin.from("admin_actions").insert({
    admin_id: entry.adminId,
    action: entry.action,
    target_user: entry.targetUser || null,
    target_email: entry.targetEmail || null,
    details: entry.details || null,
  });
}

export const TICKET_CATEGORIES = [
  { value: "payment", label: "Payment or refund" },
  { value: "report", label: "Problem with my report" },
  { value: "technical", label: "Technical issue (mic, camera, errors)" },
  { value: "account", label: "Account or CV" },
  { value: "feedback", label: "Feedback or suggestion" },
  { value: "other", label: "Something else" },
];
