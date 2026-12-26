import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow, tooMany } from "@/lib/rate-limit";
import { removeAccount } from "@/lib/remove-account";

// A candidate deletes their own account and personal data (India DPDP Act: right to erasure).
// Removes stored CV files, tests, CV Studio data and the sign-in account (which removes the profile, interviews,
// reports, payments history and tickets through the database's own cascade). Workspace owners must hand over
// or close their employer workspace first; admin accounts are removed by a super admin.
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`delete:${user.id}`, 3, 600)) return tooMany();
  const body = (await request.json().catch(() => ({}))) as { confirm?: string };
  if (String(body.confirm || "").trim().toUpperCase() !== "DELETE") return NextResponse.json({ error: 'Type DELETE to confirm.' }, { status: 400 });

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("is_admin, email").eq("id", user.id).maybeSingle();
  if (profile?.is_admin) return NextResponse.json({ error: "Admin accounts are removed by a super admin." }, { status: 403 });
  const { data: owner } = await admin.from("org_members").select("org_id").eq("user_id", user.id).eq("role", "owner").limit(1);
  if (owner?.length) return NextResponse.json({ error: "You own an employer workspace. Contact support to hand it over or close it before deleting your account." }, { status: 400 });

  const email = (user.email || profile?.email || "").toLowerCase();

  if (await removeAccount(admin, user.id, email)) return NextResponse.json({ error: "Couldn't delete your account. Please contact support." }, { status: 500 });
  await admin.from("admin_actions").insert({ admin_id: null, action: "account_self_deleted", details: { at: new Date().toISOString() } });
  return NextResponse.json({ ok: true });
}
