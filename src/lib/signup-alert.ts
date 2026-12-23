import "server-only";
import { after } from "next/server";
import type { User } from "@supabase/supabase-js";
import { mailTeam } from "@/lib/alerts";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Emails the team the first time a new account is seen signed in. Safe to call on every sign-in: the account is claimed
 * in the database first, so it is reported once. Anything missed here is picked up by /api/cron/team-digest.
 */
export function notifySignup(user: Pick<User, "id" | "email" | "app_metadata">) {
  if (process.env.VERCEL_ENV === "preview") return; // previews share the live database
  after(async () => {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("profiles")
        .update({ team_notified_at: new Date().toISOString() })
        .eq("id", user.id)
        .is("team_notified_at", null)
        .select("full_name, target_role");
      const p = data?.[0];
      if (!p) return;
      const how = user.app_metadata?.provider === "google" ? "with Google" : "with an email address";
      const sent = await mailTeam(`Proveo: new sign-up, ${p.full_name || user.email || "a new user"}`, [
        `${p.full_name || "A new user"} (${user.email || "no email"}) has registered on Proveo ${how}.`,
        ...(p.target_role ? [`Preparing for: ${p.target_role}.`] : []),
      ]);
      // Not sent: hand it back so the daily summary reports it.
      if (!sent) await admin.from("profiles").update({ team_notified_at: null }).eq("id", user.id);
    } catch (e) {
      console.error("Sign-up alert failed", (e as Error).message);
    }
  });
}
