import { NextResponse } from "next/server";
import { requireOrg } from "@/lib/employers";
import { orgBillingBlock } from "@/lib/org-billing";
import { sendInviteEmail, siteOrigin } from "@/lib/invite-mail";
import { isOn } from "@/lib/switches";
import { buildEnglishItems } from "@/lib/assessments/english-content";
import { drawAptitudeIds } from "@/lib/assessments/aptitude-bank";
import { ASSESSMENT_DAYS, ORG_DAILY_TEST_CAP } from "@/lib/config";

export const maxDuration = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type Out = { screenId: string; name: string; status: "sent" | "link_only" | "failed" | "skipped"; message?: string; link?: string };

// Sends the aptitude test or the spoken English test to chosen candidates of a role. Each candidate gets a
// personal one-time link; results go to the employer only. Tests are free to send within a daily limit.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { roleId?: string; kind?: string; screenIds?: string[] };
  const kind = body.kind === "aptitude" ? "aptitude" : body.kind === "english" ? "english" : null;
  if (!body.roleId || !kind) return NextResponse.json({ error: "Choose a role and a test." }, { status: 400 });
  const ids = Array.isArray(body.screenIds) ? [...new Set(body.screenIds)].slice(0, 100) : [];
  if (!ids.length) return NextResponse.json({ error: "Choose at least one candidate." }, { status: 400 });

  const g = await requireOrg(body.roleId);
  if (!g.ok) return g.response;
  const { admin, org } = g;
  const role = g.role!;
  if (!(await isOn(kind === "aptitude" ? "employer_aptitude" : "employer_english"))) {
    return NextResponse.json({ error: `The ${kind === "aptitude" ? "aptitude" : "English"} test is paused for maintenance. Please try again later.` }, { status: 503 });
  }
  const billingBlock = await orgBillingBlock(admin, org.id);
  if (billingBlock) return NextResponse.json({ error: billingBlock }, { status: 402 });

  const { count: today } = await admin.from("assessments").select("id", { count: "exact", head: true }).eq("org_id", org.id).gte("created_at", new Date(Date.now() - 86400000).toISOString());
  let capLeft = ORG_DAILY_TEST_CAP - (today || 0);
  if (capLeft <= 0) return NextResponse.json({ error: `Daily limit of ${ORG_DAILY_TEST_CAP} tests reached. You can send more tomorrow.` }, { status: 429 });

  const { data: screens } = await admin.from("cv_screens").select("id, candidate_name, candidate_email").eq("org_role_id", role.id).in("id", ids);
  if (!screens?.length) return NextResponse.json({ error: "No candidates found." }, { status: 400 });

  // One open or finished test of the same kind per candidate: no duplicates.
  const { data: existing } = await admin.from("assessments").select("cv_screen_id, status, expires_at").eq("kind", kind).eq("org_role_id", role.id).in("cv_screen_id", screens.map((s) => s.id));
  const busy = new Set((existing || []).filter((e) => e.status === "completed" || new Date(e.expires_at) > new Date()).map((e) => e.cv_screen_id));

  const origin = siteOrigin(request);
  const results: Out[] = [];
  for (const s of screens) {
    const name = s.candidate_name || "Candidate";
    const email = (s.candidate_email || "").trim().toLowerCase();
    if (busy.has(s.id)) { results.push({ screenId: s.id, name, status: "skipped", message: "Already sent." }); continue; }
    if (!EMAIL_RE.test(email)) { results.push({ screenId: s.id, name, status: "skipped", message: "No email address on the CV." }); continue; }
    if (capLeft <= 0) { results.push({ screenId: s.id, name, status: "skipped", message: "Daily limit reached." }); continue; }

    const { data: row, error } = await admin
      .from("assessments")
      .insert({
        kind,
        source: "employer",
        email,
        candidate_name: name,
        org_id: org.id,
        org_role_id: role.id,
        cv_screen_id: s.id,
        items: kind === "english" ? buildEnglishItems() : drawAptitudeIds(),
        created_by: g.user.id,
        expires_at: new Date(Date.now() + ASSESSMENT_DAYS * 86400000).toISOString(),
      })
      .select("id, token")
      .single();
    if (error || !row) {
      console.error("Create assessment failed", error?.message);
      results.push({ screenId: s.id, name, status: "failed", message: "Couldn't create the test." });
      continue;
    }
    capLeft -= 1;
    const path = `/test/${row.token}`;
    const mail = await sendInviteEmail({ email, org: org.name, note: `to take a short ${kind === "english" ? "spoken English" : "aptitude"} test for the role of ${role.title}`, path, origin });
    await admin.from("assessments").update({ email_status: mail }).eq("id", row.id);
    results.push({ screenId: s.id, name, status: mail, link: `${origin}${path}`, message: mail === "link_only" ? "Already has an Interviewly account. Send them the link." : mail === "failed" ? "Email didn't send. Copy the link and send it yourself." : undefined });
  }
  return NextResponse.json({ results });
}
