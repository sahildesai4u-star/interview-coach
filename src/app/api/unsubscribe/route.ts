import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validUnsubToken } from "@/lib/nudges";

// Unsubscribe from reminder emails. Works from the page button and from the mail app's one-click "Unsubscribe".
async function handle(request: Request) {
  const url = new URL(request.url);
  let u = url.searchParams.get("u") || "";
  let t = url.searchParams.get("t") || "";
  if (request.method === "POST") {
    const form = await request.formData().catch(() => null);
    if (form) {
      u = String(form.get("u") || u);
      t = String(form.get("t") || t);
    }
  }
  if (!/^[0-9a-f-]{36}$/.test(u) || !validUnsubToken(u, t)) return NextResponse.json({ error: "This link isn't valid." }, { status: 400 });
  await createAdminClient().from("profiles").update({ email_optout: true }).eq("id", u);
  if (request.headers.get("content-type")?.includes("application/x-www-form-urlencoded") && !request.headers.get("list-unsubscribe")) {
    return NextResponse.redirect(new URL("/unsubscribe?done=1", request.url), 303);
  }
  return NextResponse.json({ ok: true });
}
export const POST = handle;
