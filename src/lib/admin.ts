import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { PRACTICE } from "@/lib/practice/flag";
import { adminState, hasPass, type AdminState } from "@/lib/second";

export type AdminLevel = "super" | "support";
export type Ctx = { user: { id: string; email?: string | null }; admin: ReturnType<typeof createAdminClient>; level: AdminLevel; state: AdminState };
/** out: not signed in. no: not an admin. setup: an admin without an authenticator. code: the authenticator's code is still missing. */
export type Gate = { step: "out" } | { step: "no" } | ({ step: "setup" | "code" | "in" } & Ctx);

/** How far the person asking has come. Worked out once for each request, from the server's own records. */
export const adminGate = cache(async (): Promise<Gate> => {
  const { user } = await getUser();
  if (!user) return { step: "out" };
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("is_admin, admin_level").eq("id", user.id).single();
  if (!data?.is_admin) return { step: "no" };
  const state = await adminState(user.id), ctx = { user, admin, level: (data.admin_level === "super" ? "super" : "support") as AdminLevel, state };
  if (state.second?.on) return { step: (await hasPass(state)) ? "in" : "code", ...ctx };
  // The practice copy holds nobody's data, so there the authenticator can be tried but isn't demanded.
  return { step: PRACTICE ? "in" : "setup", ...ctx };
});

/** The signed-in admin after both steps, or null. Every admin page and every admin action asks this first. */
export async function requireAdmin(): Promise<Ctx | null> {
  const g = await adminGate();
  return g.step === "in" ? g : null;
}

/** Super admins only: team, plans and quotas, feature switches. */
export async function requireSuperAdmin() {
  const ctx = await requireAdmin();
  return ctx && ctx.level === "super" ? ctx : null;
}

/** For pages: lets an admin in, sends them to the step that is missing, and shows everyone else "not found". */
export async function admit(level?: "super"): Promise<Ctx> {
  const g = await adminGate();
  if (g.step === "out") redirect("/login?next=/admin");
  if (g.step === "setup" || g.step === "code") redirect("/second-step");
  if (g.step !== "in" || (level === "super" && g.level !== "super")) notFound();
  return g;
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
