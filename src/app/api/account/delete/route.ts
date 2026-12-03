import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow, tooMany } from "@/lib/rate-limit";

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

  // 1. Stored CV files (all versions) in the private cvs bucket.
  const { data: files } = await admin.storage.from("cvs").list(user.id, { limit: 1000 });
  if (files?.length) await admin.storage.from("cvs").remove(files.map((f) => `${user.id}/${f.name}`));

  // 2. Rows that are not removed by the cascade, or that hold the email address.
  await admin.from("assessments").delete().eq("user_id", user.id);
  if (email) await admin.from("assessments").delete().eq("email", email);
  await admin.from("cv_build_results").delete().eq("user_id", user.id);
  await admin.from("cv_builds").delete().eq("user_id", user.id);
  await admin.from("ats_checks").delete().eq("user_id", user.id);
  await admin.from("org_members").delete().eq("user_id", user.id);
  if (email) await admin.from("org_pending_members").delete().eq("email", email);
  await admin.from("admin_actions").update({ target_email: null }).eq("target_user", user.id);

  // 3. The sign-in account itself; the profile, interviews, reports, payments and tickets go with it.
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("Account deletion failed", error.message);
    return NextResponse.json({ error: "Couldn't delete your account. Please contact support." }, { status: 500 });
  }
  await admin.from("admin_actions").insert({ admin_id: null, action: "account_self_deleted", details: { at: new Date().toISOString() } });
  return NextResponse.json({ ok: true });
}
