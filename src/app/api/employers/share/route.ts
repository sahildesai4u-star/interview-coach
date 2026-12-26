import { NextResponse } from "next/server";
import { requireOrg } from "@/lib/employers";
import { siteOrigin } from "@/lib/invite-mail";
import { SHARE_LINK_DAYS } from "@/lib/config";
import { isOn } from "@/lib/switches";

// Creates a read-only link to 1-10 candidates of one role, for a hiring manager without an account.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { roleId?: string; screenIds?: string[] };
  if (!body.roleId) return NextResponse.json({ error: "Missing role." }, { status: 400 });
  const g = await requireOrg(body.roleId, { allowInactive: true });
  if (!g.ok) return g.response;
  if (!(await isOn("employer_sharing"))) return NextResponse.json({ error: "Share links are paused for maintenance. Please try again later." }, { status: 503 });

  const ids = Array.isArray(body.screenIds) ? [...new Set(body.screenIds)].slice(0, 10) : [];
  if (ids.length === 0) return NextResponse.json({ error: "Choose at least one candidate." }, { status: 400 });
  const { data: screens } = await g.admin.from("cv_screens").select("id").eq("org_role_id", g.role!.id).in("id", ids);
  if ((screens || []).length !== ids.length) return NextResponse.json({ error: "Some candidates aren't in this role." }, { status: 400 });

  const { data, error } = await g.admin
    .from("org_share_links")
    .insert({ org_role_id: g.role!.id, cv_screen_ids: ids, created_by: g.user.id, expires_at: new Date(Date.now() + SHARE_LINK_DAYS * 86400000).toISOString() })
    .select("token, expires_at")
    .single();
  if (error || !data) return NextResponse.json({ error: "Couldn't create the link." }, { status: 500 });
  return NextResponse.json({ link: `${siteOrigin(request)}/share/${data.token}`, expiresAt: data.expires_at });
}

// Revokes a share link early.
export async function DELETE(request: Request) {
  // Signed-in check first, so the link lookup below can't be used by strangers to test tokens.
  const { getUser } = await import("@/lib/supabase/server");
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { token?: string };
  const { data: link } = await (await import("@/lib/supabase/admin")).createAdminClient().from("org_share_links").select("org_role_id").eq("token", String(body.token || "")).maybeSingle();
  if (!link) return NextResponse.json({ error: "Link not found." }, { status: 404 });
  const g = await requireOrg(link.org_role_id, { allowInactive: true });
  if (!g.ok) return g.response;
  await g.admin.from("org_share_links").update({ revoked: true }).eq("token", String(body.token));
  return NextResponse.json({ ok: true });
}
