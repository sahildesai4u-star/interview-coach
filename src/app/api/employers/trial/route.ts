import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { planAllowance, slugify, TRIAL_DAYS } from "@/lib/orgs";
import { isOn } from "@/lib/switches";
import { logAdminAction } from "@/lib/admin";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";

// Instant self-serve employer trial: creates a workspace straight away, one per account.
export async function POST(request: Request) {
  if (!allow(`trial:${clientIp(request)}`, 5, 600)) return tooMany();
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (!(await isOn("employer_requests"))) return NextResponse.json({ error: "New employer trials are paused right now. Please try again soon." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { company?: string; size?: string; phone?: string; hires?: string };
  const company = String(body.company || "").trim().slice(0, 120);
  if (company.length < 2) return NextResponse.json({ error: "Please enter your company name." }, { status: 400 });

  const admin = createAdminClient();
  const [{ data: prof }, { count: memberships }, { count: earlier }] = await Promise.all([
    admin.from("profiles").select("is_admin, blocked").eq("id", user.id).maybeSingle(),
    admin.from("org_members").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    admin.from("admin_actions").select("id", { count: "exact", head: true }).eq("action", "employer_self_trial").eq("admin_id", user.id),
  ]);
  if (prof?.is_admin) return NextResponse.json({ error: "Admin accounts can't own an employer workspace." }, { status: 403 });
  if (prof?.blocked) return NextResponse.json({ error: "Your account is on hold. Please contact support." }, { status: 403 });
  if ((memberships || 0) > 0) return NextResponse.json({ error: "You already have an employer workspace.", redirect: "/employers" }, { status: 409 });
  if ((earlier || 0) > 0) return NextResponse.json({ error: "This account has already had a free trial. Choose a plan, or contact us." }, { status: 409 });

  const { data: org, error } = await admin
    .from("organizations")
    .insert({ name: company, slug: slugify(company), status: "active", plan: "trial", ...planAllowance("trial"), self_serve: true, period_end: new Date(Date.now() + TRIAL_DAYS * 86400000).toISOString() })
    .select("id")
    .single();
  if (error || !org) return NextResponse.json({ error: "Couldn't create your workspace. Please try again." }, { status: 500 });
  const { error: mErr } = await admin.from("org_members").insert({ org_id: org.id, user_id: user.id, role: "owner" });
  if (mErr) {
    await admin.from("organizations").delete().eq("id", org.id);
    return NextResponse.json({ error: "Couldn't create your workspace. Please try again." }, { status: 500 });
  }
  await logAdminAction(admin, { adminId: user.id, action: "employer_self_trial", targetEmail: user.email || null, details: { org_id: org.id, company, size: String(body.size || "").slice(0, 40) || null, phone: String(body.phone || "").slice(0, 20) || null, hires: String(body.hires || "").slice(0, 40) || null } });
  return NextResponse.json({ ok: true, redirect: "/employers" });
}
