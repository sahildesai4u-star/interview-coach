// @ts-nocheck
import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { demoFetch, session } from "@/demo";
export async function createClient() {
  const as = (await headers()).get("x-demo-as") || (await cookies()).get("demo_as")?.value || "";
  const value = session(as);
  return createServerClient("http://demo.local", "anon", { global: { fetch: demoFetch(as) }, cookies: { getAll: () => (value ? [{ name: "sb-demo-auth-token", value }] : []), setAll() {} } });
}
export async function getUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}
