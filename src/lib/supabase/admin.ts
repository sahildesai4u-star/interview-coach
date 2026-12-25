// @ts-nocheck
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { demoFetch } from "@/demo";
export function createAdminClient() {
  return createClient("http://demo.local", "service", { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: demoFetch("") } });
}
