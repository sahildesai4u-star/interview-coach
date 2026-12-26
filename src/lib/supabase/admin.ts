import "server-only";
import { createClient } from "@supabase/supabase-js";
import { PRACTICE } from "@/lib/practice/flag";
import { practiceClient } from "@/lib/practice/engine";

/** Server-only client with full access. Never import this in client components. */
export function createAdminClient() {
  if (PRACTICE) return practiceClient();
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
