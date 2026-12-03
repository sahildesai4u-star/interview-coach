import { NextResponse } from "next/server";
import { requireOrg, interviewsLeftForInvites } from "@/lib/employers";
import { orgBillingBlock } from "@/lib/org-billing";
import { sendInviteEmail, siteOrigin } from "@/lib/invite-mail";
import { isOn } from "@/lib/switches";
import { INVITE_DAYS } from "@/lib/config";
import { roleOpen } from "@/lib/role-retention";

export const maxDuration = 60;

type Out = { screenId: string; name: string; status: "sent" | "link_only" | "failed" | "skipped"; message?: string; link?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Invites candidates to the role's AI interview: either the chosen screens, or everyone at or above the threshold
// who hasn't been invited yet. The organization pays, so candidates never see a paywall. No one is ever rejected here.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { roleId?: string; screenIds?: string[]; aboveThreshold?: boolean };
  if (!body.roleId) return NextResponse.json({ error: "Missing role." }, { status: 400 });
  const g = await requireOrg(body.roleId);
  if (!g.ok) return g.response;
  if (g.role && !roleOpen(g.role)) return NextResponse.json({ error: "This job posting has ended, so its candidates' CVs have been deleted. Create a new posting to continue." }, { status: 410 });
  const { admin, org } = g;
  const role = g.role!;

  const billingBlock = await orgBillingBlock(admin, org.id);
  if (billingBlock) return NextResponse.json({ error: billingBlock }, { status: 402 });
  if (!(await isOn("employer_invites"))) return NextResponse.json({ error: "Interview invites are paused for maintenance. Please try again later." }, { status: 503 });
  if (!role.questions_locked) return NextResponse.json({ error: "Lock the question bank first, so every candidate is measured the same way." }, { status: 409 });

  let query = admin.from("cv_screens").select("id, candidate_name, candidate_email, match_pct, status").eq("org_role_id", role.id);
  if (body.aboveThreshold) query = query.gte("match_pct", role.threshold).eq("status", "screened");
  else if (Array.isArray(body.screenIds) && body.screenIds.length > 0) query = query.in("id", body.screenIds.slice(0, 200));
  else return NextResponse.json({ error: "Choose who to invite." }, { status: 400 });
  const { data: screens } = await query;
  if (!screens?.length) return NextResponse.json({ error: body.aboveThreshold ? "Nobody new at or above your threshold." : "No candidates found." }, { status: 400 });

  // Skip anyone who already has an invite that is still open or used.
  const { data: existing } = await admin
    .from("candidate_invites")
    .select("cv_screen_id, interview_id, expires_at")
    .in("cv_screen_id", screens.map((s) => s.id));
  const busy = new Set((existing || []).filter((i) => i.interview_id || new Date(i.expires_at) > new Date()).map((i) => i.cv_screen_id));

  let left = await interviewsLeftForInvites(admin, org);
  const origin = siteOrigin(request);
  const results: Out[] = [];

  for (const s of screens) {
    const name = s.candidate_name || "Candidate";
    if (busy.has(s.id)) { results.push({ screenId: s.id, name, status: "skipped", message: "Already invited." }); continue; }
    const email = (s.candidate_email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) { results.push({ screenId: s.id, name, status: "skipped", message: "No email address on the CV. Add one on the candidate's page." }); continue; }
    if (left <= 0) { results.push({ screenId: s.id, name, status: "skipped", message: "No interviews left on your trial." }); continue; }

    const { data: invite, error } = await admin
      .from("candidate_invites")
      .insert({
        cv_screen_id: s.id,
        org_role_id: role.id,
        email,
        expires_at: new Date(Date.now() + INVITE_DAYS * 86400000).toISOString(),
        created_by: g.user.id,
      })
      .select("id, token")
      .single();
    if (error || !invite) {
      console.error("Create invite failed", error?.message);
      results.push({ screenId: s.id, name, status: "failed", message: "Couldn't create the invite." });
      continue;
    }
    left -= 1;

    const path = `/invite/${invite.token}`;
    const mail = await sendInviteEmail({
      email,
      org: org.name,
      note: `for an online interview for the role of ${role.title}`,
      path,
      origin,
    });
    await admin.from("candidate_invites").update({ email_status: mail, sent_at: mail === "sent" ? new Date().toISOString() : null }).eq("id", invite.id);
    await admin.from("cv_screens").update({ status: "invited" }).eq("id", s.id).eq("status", "screened");
    results.push({
      screenId: s.id,
      name,
      status: mail,
      link: `${origin}${path}`,
      message: mail === "link_only" ? "They already have an account: the invitation waits on their dashboard when they sign in. You can also send them the link." : mail === "failed" ? "Email didn't send. Copy the link and send it yourself." : undefined,
    });
  }

  return NextResponse.json({ results });
}
