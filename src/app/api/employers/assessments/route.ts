import { NextResponse } from "next/server";
import { requireOrg } from "@/lib/employers";
import { orgBillingBlock } from "@/lib/org-billing";
import { sendInviteEmail, siteOrigin } from "@/lib/invite-mail";
import { isOn } from "@/lib/switches";
import { buildEnglishItems } from "@/lib/assessments/english-content";
import { drawAptitudeIds } from "@/lib/assessments/aptitude-bank";
import { buildTypingItems } from "@/lib/assessments/typing";
import { ASSESSMENT_DAYS, ORG_DAILY_TEST_CAP } from "@/lib/config";
import { roleOpen } from "@/lib/role-retention";

export const maxDuration = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type Out = { screenId: string | null; name: string; status: "sent" | "link_only" | "failed" | "skipped"; message?: string; link?: string };

// Sends the aptitude test or the spoken English test to chosen candidates of a role. Each candidate gets a
// personal one-time link; results go to the employer only. Tests are free to send within a daily limit.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { roleId?: string; kind?: string; minutes?: number; screenIds?: string[]; people?: { name?: string; email?: string }[] };
  const kind = body.kind === "aptitude" ? "aptitude" : body.kind === "english" ? "english" : body.kind === "typing" ? "typing" : null;
  const typingMinutes = [1, 3, 5].includes(Number(body.minutes)) ? Number(body.minutes) : 3;
  if (!body.roleId || !kind) return NextResponse.json({ error: "Choose a role and a test." }, { status: 400 });
  const ids = Array.isArray(body.screenIds) ? [...new Set(body.screenIds)].slice(0, 100) : [];
  // Anyone can be sent a test by typing their email, whether or not they have a CV in the role or an account with us.
  const people = (Array.isArray(body.people) ? body.people : [])
    .map((p) => ({ name: String(p.name || "").trim().slice(0, 150), email: String(p.email || "").trim().toLowerCase() }))
    .filter((p) => p.email)
    .slice(0, 50);
  if (!ids.length && !people.length) return NextResponse.json({ error: "Choose at least one candidate." }, { status: 400 });

  const g = await requireOrg(body.roleId);
  if (!g.ok) return g.response;
  if (g.role && !roleOpen(g.role)) return NextResponse.json({ error: "This job posting has ended, so its candidates' CVs have been deleted. Create a new posting to continue." }, { status: 410 });
  const { admin, org } = g;
  const role = g.role!;
  if (!(await isOn(kind === "aptitude" ? "employer_aptitude" : kind === "typing" ? "employer_typing" : "employer_english"))) {
    return NextResponse.json({ error: `The ${kind === "aptitude" ? "aptitude" : kind === "typing" ? "typing" : "English"} test is paused for maintenance. Please try again later.` }, { status: 503 });
  }
  const billingBlock = await orgBillingBlock(admin, org.id);
  if (billingBlock) return NextResponse.json({ error: billingBlock }, { status: 402 });

  const { count: today } = await admin.from("assessments").select("id", { count: "exact", head: true }).eq("org_id", org.id).gte("created_at", new Date(Date.now() - 86400000).toISOString());
  let capLeft = ORG_DAILY_TEST_CAP - (today || 0);
  if (capLeft <= 0) return NextResponse.json({ error: `Daily limit of ${ORG_DAILY_TEST_CAP} tests reached. You can send more tomorrow.` }, { status: 429 });

  const { data: screenRows } = ids.length ? await admin.from("cv_screens").select("id, candidate_name, candidate_email").eq("org_role_id", role.id).in("id", ids) : { data: [] };
  type Target = { id: string | null; candidate_name: string | null; candidate_email: string | null };
  const screens: Target[] = [...(screenRows || [])];
  const known = new Set(screens.map((s) => (s.candidate_email || "").toLowerCase()));
  for (const p of people) if (!known.has(p.email)) { known.add(p.email); screens.push({ id: null, candidate_name: p.name || null, candidate_email: p.email }); }
  if (!screens.length) return NextResponse.json({ error: "No candidates found." }, { status: 400 });

  // One open or finished test of the same kind per candidate: no duplicates.
  const { data: existing } = await admin.from("assessments").select("email, status, expires_at").eq("kind", kind).eq("org_role_id", role.id).eq("source", "employer").in("email", screens.map((s) => (s.candidate_email || "").trim().toLowerCase()).filter(Boolean));
  const busy = new Set((existing || []).filter((e) => e.status === "completed" || new Date(e.expires_at) > new Date()).map((e) => e.email));

  const origin = siteOrigin(request);
  const results: Out[] = [];
  for (const s of screens) {
    const name = s.candidate_name || s.candidate_email || "Candidate";
    const email = (s.candidate_email || "").trim().toLowerCase();
    if (busy.has(email)) { results.push({ screenId: s.id, name, status: "skipped", message: "Already sent." }); continue; }
    if (!EMAIL_RE.test(email)) { results.push({ screenId: s.id, name: name === "Candidate" ? email : name, status: "skipped", message: "That email address doesn't look right." }); continue; }
    if (capLeft <= 0) { results.push({ screenId: s.id, name, status: "skipped", message: "Daily limit reached." }); continue; }
    // Trial and Tests plan workspaces have a test allowance; other plans only have the daily limit.
    const { data: allowed } = await admin.rpc("consume_org_quota", { p_org: org.id, p_kind: "test" });
    if (allowed !== true) {
      results.push({ screenId: s.id, name, status: "skipped", message: org.plan === "trial" ? "Your trial's tests are used up or the trial has ended. Upgrade in Plan & usage." : "Your plan's tests for this month are used up. Buy a test pack or upgrade in Plan & usage." });
      continue;
    }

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
        items: kind === "english" ? buildEnglishItems() : kind === "typing" ? buildTypingItems(typingMinutes) : drawAptitudeIds(),
        created_by: g.user.id,
        expires_at: new Date(Date.now() + ASSESSMENT_DAYS * 86400000).toISOString(),
      })
      .select("id, token")
      .single();
    if (error || !row) {
      console.error("Create assessment failed", error?.message);
      await admin.rpc("release_org_test", { p_org: org.id });
      results.push({ screenId: s.id, name, status: "failed", message: "Couldn't create the test." });
      continue;
    }
    capLeft -= 1;
    const path = `/test/${row.token}`;
    const mail = await sendInviteEmail({ email, org: org.name, note: `to take a short ${kind === "english" ? "spoken English" : kind === "typing" ? `${typingMinutes}-minute typing` : "aptitude"} test for the role of ${role.title}`, path, origin });
    await admin.from("assessments").update({ email_status: mail }).eq("id", row.id);
    results.push({ screenId: s.id, name, status: mail, link: `${origin}${path}`, message: mail === "link_only" ? "They already have an account: the test waits on their dashboard when they sign in. You can also send them the link." : mail === "failed" ? "Email didn't send. Copy the link and send it yourself." : undefined });
  }
  return NextResponse.json({ results });
}
