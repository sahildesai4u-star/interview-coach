import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadInvite, maskEmail } from "@/lib/sponsored";
import { isAdminUser } from "@/lib/admin";
import { cvFollowUps } from "@/lib/claude";
import { buildCandidateQuestions } from "@/lib/question-draw";
import { BANK_DRAW, CV_FOLLOW_UPS, INTRO_QUESTION } from "@/lib/config";
import { roleOpen } from "@/lib/role-retention";
import { notifyTeam } from "@/lib/alerts";

export const maxDuration = 60;

// The candidate accepts the AI-review notice (DPDP consent, recorded with time and invite) and starts the interview.
// The organization pays: the interview is created already unlocked and one interview of the org's quota is used.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (await isAdminUser(user.id)) return NextResponse.json({ error: "Admin accounts can't take interviews." }, { status: 403 });

  const b = await loadInvite(token);
  if (!b) return NextResponse.json({ error: "This invitation link isn't valid." }, { status: 404 });
  const { invite, role, org, screen } = b;

  if ((user.email || "").toLowerCase() !== (invite.email || "").toLowerCase()) {
    return NextResponse.json({ error: `This invitation was sent to ${maskEmail(invite.email)}. Please sign in with that email.` }, { status: 403 });
  }
  if (b.interview) {
    if (b.interview.user_id !== user.id) return NextResponse.json({ error: "This invitation has already been used." }, { status: 409 });
    return NextResponse.json({ id: b.interview.id });
  }
  if (new Date(invite.expires_at) < new Date()) return NextResponse.json({ error: "This invitation has expired." }, { status: 410 });
  if (!roleOpen(role as unknown as { created_at: string; ends_at: string | null; closed_at?: string | null; cvs_deleted_at?: string | null })) return NextResponse.json({ error: "This job posting has closed." }, { status: 410 });
  if (org.status !== "active") return NextResponse.json({ error: `${org.name} isn't accepting interviews right now. Please contact them.` }, { status: 403 });
  if (!role.questions_locked) return NextResponse.json({ error: "This interview isn't ready yet. Please try again later." }, { status: 409 });

  const body = (await request.json().catch(() => ({}))) as { consent?: boolean; noCamera?: boolean };
  if (body.consent !== true) return NextResponse.json({ error: "Please read and accept the notice to continue." }, { status: 400 });
  const mode: "video" | "audio" = (invite.mode || role.interview_mode) === "audio" || body.noCamera ? "audio" : "video";

  const admin = createAdminClient();
  // Claim the invite (stops a double click from starting two interviews or charging twice).
  // A claim older than 3 minutes with no interview was cut off part-way, so it can be taken again.
  const stale = new Date(Date.now() - 3 * 60_000).toISOString();
  const { data: claimed } = await admin
    .from("candidate_invites")
    .update({ consent_at: new Date().toISOString() })
    .eq("id", invite.id)
    .is("interview_id", null)
    .or(`consent_at.is.null,consent_at.lt.${stale}`)
    .select("id");
  if (!claimed?.length) return NextResponse.json({ error: "Your interview is already being prepared. Please refresh in a moment." }, { status: 409 });
  const release = () => admin.from("candidate_invites").update({ consent_at: null }).eq("id", invite.id).is("interview_id", null);

  const { data: charged, error: rpcErr } = await admin.rpc("consume_org_quota", { p_org: org.id, p_kind: "interview" });
  if (rpcErr || charged !== true) {
    await release();
    return NextResponse.json({ error: `${org.name} has no interviews left on its plan. Please let them know.` }, { status: 402 });
  }

  // Questions: a draw from the locked bank covering every skill area, plus two about this candidate's own CV.
  let followUps: { question: string; what_good_looks_like: string }[] = [];
  if (role.question_mode === "random" && screen.cv_text) {
    try {
      followUps = await cvFollowUps({ cvText: screen.cv_text, roleTitle: role.title, jdText: role.jd_text || "", count: CV_FOLLOW_UPS });
    } catch (e) {
      console.warn("CV follow-ups failed; continuing without them", (e as Error).message);
    }
  }
  const questions = buildCandidateQuestions({ bank: role.questions, drawCount: BANK_DRAW, mode: role.question_mode, roleId: role.id, intro: INTRO_QUESTION, followUps });

  const { data: interview, error } = await admin
    .from("interviews")
    .insert({
      user_id: user.id,
      mode,
      target_role: role.title,
      questions,
      price_inr: 0,
      paid: true, // sponsored: never a paywall
      org_id: org.id,
      invite_id: invite.id,
      integrity: { tab_switches: 0 },
    })
    .select("id")
    .single();
  if (error || !interview) {
    console.error("Create sponsored interview failed", error?.message);
    notifyTeam(`start:${user.id}`, "Proveo: a candidate couldn't start an employer interview", [`${user.email || "A candidate"} accepted an invitation from ${org.name}, but the interview couldn't start. They can try again.`]);
    await admin.rpc("refund_org_quota", { p_org: org.id, p_kind: "interview" });
    await release();
    return NextResponse.json({ error: "Couldn't start the interview. Please try again." }, { status: 500 });
  }

  await admin.from("candidate_invites").update({ interview_id: interview.id }).eq("id", invite.id);
  await admin.from("cv_screens").update({ status: "started" }).eq("id", screen.id).in("status", ["screened", "invited"]);
  return NextResponse.json({ id: interview.id });
}
