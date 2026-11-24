import "server-only";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Returns the signed-in admin, or null if the user isn't an admin. */
export async function requireAdmin() {
  const { user } = await getUser();
  if (!user) return null;
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!data?.is_admin) return null;
  return { user, admin };
}

export async function logAdminAction(
  admin: ReturnType<typeof createAdminClient>,
  entry: { adminId: string; action: string; targetUser?: string | null; targetEmail?: string | null; details?: Record<string, unknown> },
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
