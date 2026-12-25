import { createBrowserClient } from "@supabase/ssr";
export function createClient() {
  return createBrowserClient(`${typeof window === "undefined" ? "http://demo.local" : window.location.origin}/demo-off`, "anon");
}
