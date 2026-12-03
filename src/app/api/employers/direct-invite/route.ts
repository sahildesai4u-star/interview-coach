import { NextResponse } from "next/server";
import { requireOrg, interviewsLeftForInvites } from "@/lib/employers";
import { orgBillingBlock } from "@/lib/org-billing";
import { sendInviteEmail, siteOrigin } from "@/lib/invite-mail";
import { isOn } from "@/lib/switches";
import { extractCvText } from "@/lib/cv";
import { INVITE_DAYS, ORG_MAX_CV_BYTES } from "@/lib/config";
import { roleOpen } from "@/lib/role-retention";

export const maxDuration = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Invites one person straight to the role's AI interview, without a CV screen: the employer types the name and
// email and uploads the CV (kept for the CV follow-up questions and the report). It uses one interview from the
// employer's allowance, never a CV screen, never charges the candidate, and never appears on the candidate side.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Couldn't read the upload." }, { status: 400 });
  const roleId = String(form.get("roleId") || "");
  const name = String(form.get("name") || "").trim().slice(0, 150);
  const email = String(form.get("email") || "").trim().toLowerCase();
  const mode = form.get("mode") === "audio" ? "audio" : "video";
  const file = form.get("file");
  if (!roleId) return NextResponse.json({ error: "Missing role." }, { status: 400 });
  if (!name) return NextResponse.json({ error: "Enter the candidate's name." }, { status: 400 });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Upload the candidate's CV (PDF or Word)." }, { status: 400 });

  const g = await requireOrg(roleId);
  if (!g.ok) return g.response;
  if (g.role && !roleOpen(g.role)) return NextResponse.json({ error: "This job posting has ended, so its candidates' CVs have been deleted. Create a new posting to continue." }, { status: 410 });
  const { admin, org } = g;
  const role = g.role!;
  if (!(await isOn("employer_direct_invites")) || !(await isOn("employer_invites"))) {
    return NextResponse.json({ error: "Direct invites are paused for maintenance. Please try again later." }, { status: 503 });
  }
  const billingBlock = await orgBillingBlock(admin, org.id);
  if (billingBlock) return NextResponse.json({ error: billingBlock }, { status: 402 });
  if (!role.questions_locked) return NextResponse.json({ error: "Lock the question bank first, so every candidate is measured the same way." }, { status: 409 });
  if ((await interviewsLeftForInvites(admin, org)) <= 0) return NextResponse.json({ error: "No interviews left on your plan." }, { status: 402 });

  const lower = file.name.toLowerCase();
  if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) return NextResponse.json({ error: "Only PDF or Word (.docx) files are supported." }, { status: 400 });
  if (file.size > ORG_MAX_CV_BYTES) return NextResponse.json({ error: "File is larger than 4 MB." }, { status: 400 });

  const { data: dup } = await admin.from("cv_screens").select("id").eq("org_role_id", role.id).eq("candidate_email", email).limit(1);
  if (dup?.length) return NextResponse.json({ error: "This person is already in this role. Invite them from the hiring board." }, { status: 409 });

  let text: string;
  try {
    text = await extractCvText(file);
  } catch {
    return NextResponse.json({ error: "Couldn't read this file. It may be damaged or password-protected." }, { status: 400 });
  }
  if (text.length < 150) return NextResponse.json({ error: "No readable text found (it may be a scanned image). Upload a text-based PDF or Word file." }, { status: 400 });

  const id = crypto.randomUUID();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  const path = `${org.id}/${role.id}/${id}-${safeName}`;
  const { error: upErr } = await admin.storage
    .from("org-cvs")
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: lower.endsWith(".pdf") ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  if (upErr) {
    console.error("Direct invite CV upload failed", upErr.message);
    return NextResponse.json({ error: "Couldn't store the CV. Please try again." }, { status: 500 });
  }

  // No consume_org_quota call here: a direct invite never uses a CV screen. The interview itself is charged
  // when the candidate starts it, like every other invite.
  const { error: insErr } = await admin.from("cv_screens").insert({
    id,
    org_role_id: role.id,
    candidate_name: name,
    candidate_email: email,
    storage_path: path,
    match_pct: null,
    summary: "Invited directly. The CV was not scored.",
    status: "invited",
    cv_text: text.slice(0, 20000),
  });
  if (insErr) {
    console.error("Direct invite screen insert failed", insErr.message);
    await admin.storage.from("org-cvs").remove([path]);
    return NextResponse.json({ error: "Couldn't save the candidate. Please try again." }, { status: 500 });
  }

  const { data: invite, error: invErr } = await admin
    .from("candidate_invites")
    .insert({
      cv_screen_id: id,
      org_role_id: role.id,
      email,
      mode,
      direct: true,
      expires_at: new Date(Date.now() + INVITE_DAYS * 86400000).toISOString(),
      created_by: g.user.id,
    })
    .select("id, token")
    .single();
  if (invErr || !invite) {
    console.error("Direct invite create failed", invErr?.message);
    await admin.from("cv_screens").delete().eq("id", id);
    await admin.storage.from("org-cvs").remove([path]);
    return NextResponse.json({ error: "Couldn't create the invite." }, { status: 500 });
  }

  const origin = siteOrigin(request);
  const link = `/invite/${invite.token}`;
  const mail = await sendInviteEmail({ email, org: org.name, note: `for an online ${mode} interview for the role of ${role.title}`, path: link, origin });
  await admin.from("candidate_invites").update({ email_status: mail, sent_at: mail === "sent" ? new Date().toISOString() : null }).eq("id", invite.id);

  return NextResponse.json({
    ok: true,
    status: mail,
    link: `${origin}${link}`,
    message: mail === "sent" ? `Invitation emailed to ${email}.` : mail === "link_only" ? "They already have an account: the invitation waits on their dashboard when they sign in. You can also send them the link below." : "The email didn't send. Copy the link below and send it yourself.",
  });
}
