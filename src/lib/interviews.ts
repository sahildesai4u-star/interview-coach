import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Loads an interview with the service key after checking it belongs to the user. */
export async function loadOwnInterview(id: string, userId: string) {
  const admin = createAdminClient();
  const { data } = await admin.from("interviews").select("*").eq("id", id).single();
  if (!data || data.user_id !== userId) return { admin, interview: null };
  return { admin, interview: data };
}
