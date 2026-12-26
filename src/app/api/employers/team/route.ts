import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/employers";
import { addMemberByEmail } from "@/lib/orgs";
import { siteOrigin } from "@/lib/invite-mail";
import { isOn } from "@/lib/switches";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// The workspace owner invites an HR colleague (recruiter). Limited by the plan's number of logins.
export async function POST(request: Request) {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  if (g.org.status !== "active") return NextResponse.json({ error: "Your workspace must be active to add people." }, { status: 403 });
  if (!(await isOn("employer_team"))) return NextResponse.json({ error: "Adding people is paused for maintenance. Please try again later." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { email?: string };
  const email = String(body.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  const res = await addMemberByEmail(g.admin, { orgId: g.org.id, orgName: g.org.name, email, role: "recruiter", origin: siteOrigin(request) });
  if (res.status === "seat_limit") {
    return NextResponse.json({ error: `Your plan allows ${res.limit} login${res.limit === 1 ? "" : "s"}. Upgrade to Growth to add more HR colleagues.` }, { status: 400 });
  }
  if (res.status === "admin") return NextResponse.json({ error: "That email can't be added. Please use a different work email." }, { status: 400 });
  if (res.status === "failed") return NextResponse.json({ error: "Couldn't add that person. Please try again." }, { status: 500 });
  return NextResponse.json({ ok: true, status: res.status });
}

// Removes a recruiter or a pending invitation. Owners can't remove themselves (ask support to hand over ownership).
export async function DELETE(request: Request) {
  const g = await requireOwner();
  if (!g.ok) return g.response;
  const body = (await request.json().catch(() => ({}))) as { userId?: string; pendingId?: string };
  if (body.userId) {
    if (body.userId === g.user.id) return NextResponse.json({ error: "You can't remove yourself. Contact support to hand over ownership." }, { status: 400 });
    const { data: m } = await g.admin.from("org_members").select("role").eq("org_id", g.org.id).eq("user_id", body.userId).maybeSingle();
    if (m?.role === "owner") return NextResponse.json({ error: "Owners can only be changed by our team." }, { status: 400 });
    await g.admin.from("org_members").delete().eq("org_id", g.org.id).eq("user_id", body.userId);
  } else if (body.pendingId) {
    await g.admin.from("org_pending_members").delete().eq("org_id", g.org.id).eq("id", body.pendingId);
  } else return NextResponse.json({ error: "Nothing to remove." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
