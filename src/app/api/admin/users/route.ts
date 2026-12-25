import { NextResponse } from "next/server";
import { requireAdmin, logAdminAction } from "@/lib/admin";

type Body = {
  email?: string;
  action?: "grant" | "block" | "unblock" | "reset_identity" | "reset_cv_limit" | "unlock_interview" | "make_admin" | "remove_admin";
  mode?: "audio" | "video";
  count?: number;
  interviewId?: string;
  note?: string;
};

// Admin actions on a customer, looked up by email.
export async function POST(request: Request) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const { admin, user } = ctx;
  const body = (await request.json().catch(() => ({}))) as Body;

  const email = String(body.email || "").trim().toLowerCase();
  if (!email) return NextResponse.json({ error: "Enter the customer's email." }, { status: 400 });
  const { data: target } = await admin.from("profiles").select("*").eq("email", email).maybeSingle();
  if (!target) {
    return NextResponse.json({ error: "No account with that email yet. Ask them to sign in once first, then try again." }, { status: 404 });
  }

  let message = "";
  const details: Record<string, unknown> = { note: body.note || null };

  switch (body.action) {
    case "grant": {
      const mode = body.mode === "video" ? "video" : "audio";
      const count = Math.max(1, Math.min(10, Math.floor(Number(body.count) || 1)));
      const { error } = await admin.rpc("add_credits", { p_user: target.id, p_mode: mode, p_n: count });
      if (error) return NextResponse.json({ error: "Couldn't add credits." }, { status: 500 });
      Object.assign(details, { mode, count });
      message = `Gave ${count} free ${mode} interview${count > 1 ? "s" : ""} to ${target.email}.`;
      break;
    }
    case "block":
    case "unblock":
      if (target.id === user.id) return NextResponse.json({ error: "You can't block yourself." }, { status: 400 });
      // Admin accounts are managed on the Team page by a super admin, never blocked from here.
      if (target.is_admin) return NextResponse.json({ error: "That is an admin account. Manage admins from the Team page." }, { status: 403 });
      await admin.from("profiles").update({ blocked: body.action === "block" }).eq("id", target.id);
      message = `${target.email} ${body.action === "block" ? "blocked" : "unblocked"}.`;
      break;
    case "reset_identity":
      // Lets a genuine customer whose CV name was misread (or legally changed) re-link their account.
      Object.assign(details, { previous: target.identity_name });
      await admin.from("profiles").update({ identity_name: null }).eq("id", target.id);
      message = `Identity lock cleared for ${target.email}. Their next CV upload will set it again.`;
      break;
    case "reset_cv_limit":
      await admin.from("profiles").update({ cv_uploads_30d: 0, cv_window_start: null }).eq("id", target.id);
      message = `CV upload limit reset for ${target.email}.`;
      break;
    case "unlock_interview": {
      const { data: iv } = await admin.from("interviews").select("id, user_id").eq("id", body.interviewId || "").maybeSingle();
      if (!iv || iv.user_id !== target.id) return NextResponse.json({ error: "Interview not found for this customer." }, { status: 404 });
      await admin.from("interviews").update({ paid: true }).eq("id", iv.id);
      Object.assign(details, { interview: iv.id });
      message = "Report unlocked free of charge.";
      break;
    }
    case "make_admin":
    case "remove_admin":
      // Admin access is granted and removed only by a super admin on the Team page (/api/admin/team).
      return NextResponse.json({ error: "Manage admin access from the Team page (super admins only)." }, { status: 403 });
    default:
      return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }

  await logAdminAction(admin, { adminId: user.id, action: body.action!, targetUser: target.id, targetEmail: target.email, details });
  return NextResponse.json({ ok: true, message });
}
