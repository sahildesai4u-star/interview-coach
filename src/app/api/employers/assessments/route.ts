import { NextResponse } from "next/server";
import { requireOrg } from "@/lib/employers";
import { orgBillingBlock } from "@/lib/org-billing";
import { sendInviteEmail, siteOrigin } from "@/lib/invite-mail";
import { isOn } from "@/lib/switches";
import { buildEnglishItems } from "@/lib/assessments/english-content";
import { drawAptitudeIds } from "@/lib/assessments/aptitude-bank";
import { buildTypingItems } from "@/lib/assessments/typing";
import { buildCallItems } from "@/lib/assessments/call-scenarios";
import { ASSESSMENT_DAYS, ORG_DAILY_TEST_CAP } from "@/lib/config";
import { roleOpen } from "@/lib/role-retention";

export const maxDuration = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type Out = { screenId: string | null; name: string; status: "sent" | "link_only" | "failed" | "skipped"; message?: string; link?: string };
type Kind = "english" | "aptitude" | "typing" | "call";
const ORDER: Kind[] = ["english", "typing", "call", "aptitude"]; // the order a candidate takes them in
const SWITCH = { english: "employer_english", aptitude: "employer_aptitude", typing: "employer_typing", call: "employer_call" } as const;
const NAME: Record<Kind, string> = { english: "spoken English", aptitude: "aptitude", typing: "typing", call: "customer call" };

// Sends one or more tests (aptitude, spoken English, typing, customer call) to chosen candidates of a role.
// Each test gets its own one-time link; when several are sent together they share a bundle, so the candidate
// gets one email and moves from one test to the next. Results go to the employer only.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { roleId?: string; kind?: string; kinds?: string[]; minutes?: number; lang?: string; screenIds?: string[]; people?: { name?: string; email?: string }[] };
  const asked = new Set([...(Array.isArray(body.kinds) ? body.kinds : []), ...(body.kind ? [body.kind] : [])]);
  const kinds = ORDER.filter((k) => asked.has(k));
  const typingMinutes = [1, 3, 5].includes(Number(body.minutes)) ? Number(body.minutes) : 3;
  const callLang = body.lang === "hinglish" ? "hinglish" : "english";
  if (!body.roleId || !kinds.length) return NextResponse.json({ error: "Choose a role and at least one test." }, { status: 400 });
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
  for (const k of kinds) {
    if (!(await isOn(SWITCH[k]))) return NextResponse.json({ error: `The ${NAME[k]} test is paused for maintenance. Please try again later.` }, { status: 503 });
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
  const { data: existing } = await admin.from("assessments").select("email, kind, status, expires_at").in("kind", kinds).eq("org_role_id", role.id).eq("source", "employer").in("email", screens.map((s) => (s.candidate_email || "").trim().toLowerCase()).filter(Boolean));
  const busy = new Set((existing || []).filter((e) => e.status === "completed" || new Date(e.expires_at) > new Date()).map((e) => `${e.kind}:${e.email}`));

  const origin = siteOrigin(request);
  const results: Out[] = [];
  for (const s of screens) {
    const name = s.candidate_name || s.candidate_email || "Candidate";
    const email = (s.candidate_email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) { results.push({ screenId: s.id, name: name === "Candidate" ? email : name, status: "skipped", message: "That email address doesn't look right." }); continue; }
    const todo = kinds.filter((k) => !busy.has(`${k}:${email}`));
    if (!todo.length) { results.push({ screenId: s.id, name, status: "skipped", message: kinds.length > 1 ? "Already has these tests." : "Already sent." }); continue; }
    const bundleId = todo.length > 1 ? crypto.randomUUID() : null;
    const made: { id: string; token: string; kind: Kind }[] = [];
    let stop = "";
    for (const kind of todo) {
      if (capLeft <= 0) { stop = "Daily limit reached."; break; }
      // Trial and Tests plan workspaces have a test allowance; other plans only have the daily limit. Each test counts once.
      const { data: allowed } = await admin.rpc("consume_org_quota", { p_org: org.id, p_kind: "test" });
      if (allowed !== true) {
        stop = org.plan === "trial" ? "Your trial's tests are used up or the trial has ended. Upgrade in Plan & usage." : "Your plan's tests for this month are used up. Buy a test pack or upgrade in Plan & usage.";
        break;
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
          bundle_id: bundleId,
          items: kind === "english" ? buildEnglishItems() : kind === "typing" ? buildTypingItems(typingMinutes) : kind === "call" ? buildCallItems(callLang) : drawAptitudeIds(),
          created_by: g.user.id,
          expires_at: new Date(Date.now() + ASSESSMENT_DAYS * 86400000).toISOString(),
        })
        .select("id, token")
        .single();
      if (error || !row) {
        console.error("Create assessment failed", error?.message);
        await admin.rpc("release_org_test", { p_org: org.id });
        stop = "Couldn't create the test.";
        break;
      }
      capLeft -= 1;
      made.push({ id: row.id, token: row.token, kind });
    }
    if (!made.length) { results.push({ screenId: s.id, name, status: stop === "Couldn't create the test." ? "failed" : "skipped", message: stop }); continue; }

    const path = `/test/${made[0].token}`;
    const what = made.map((m) => (m.kind === "typing" ? `${typingMinutes}-minute typing` : NAME[m.kind]));
    const list = what.length === 1 ? `a short ${what[0]} test` : `${what.length} short tests (${what.slice(0, -1).join(", ")} and ${what[what.length - 1]})`;
    const mail = await sendInviteEmail({ email, org: org.name, note: `to take ${list} for the role of ${role.title}`, path, origin });
    await admin.from("assessments").update({ email_status: mail }).in("id", made.map((m) => m.id));
    const partial = made.length < todo.length ? ` Only ${made.length} of ${todo.length} tests were sent: ${stop}` : "";
    results.push({ screenId: s.id, name, status: mail, link: `${origin}${path}`, message: (mail === "link_only" ? "They already have an account: the test waits on their dashboard when they sign in. You can also send them the link." : mail === "failed" ? "Email didn't send. Copy the link and send it yourself." : "") + partial || undefined });
  }
  return NextResponse.json({ results });
}
