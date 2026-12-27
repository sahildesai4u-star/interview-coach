import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendInviteEmail, siteOrigin } from "@/lib/invite-mail";
import { REMIND_AFTER_DAYS } from "@/lib/config";
import { runNudges } from "@/lib/nudges";
import { cronAllowed } from "@/lib/cron";
import { job } from "@/lib/watch";

export const maxDuration = 300;

// Daily (vercel.json): one reminder to candidates who were emailed an invite REMIND_AFTER_DAYS+ days ago and haven't
// started. Safe to call any time: it only ever sends one reminder per invite, and only to people already invited.
async function run(request: Request) {
  if (!cronAllowed(request, 4, 30)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - REMIND_AFTER_DAYS * 86400000).toISOString();
  const { data: due } = await admin
    .from("candidate_invites")
    .select("id, token, email, org_role_id")
    .eq("email_status", "sent")
    .is("interview_id", null)
    .is("reminded_at", null)
    .lt("sent_at", cutoff)
    .gt("expires_at", new Date().toISOString())
    .limit(40);

  const origin = siteOrigin(request);
  let sent = 0;
  for (const inv of due || []) {
    // Mark first so a retry or a second call can never send twice.
    const { data: claimed } = await admin.from("candidate_invites").update({ reminded_at: new Date().toISOString() }).eq("id", inv.id).is("reminded_at", null).select("id");
    if (!claimed?.length || !inv.email) continue;
    const { data: role } = await admin.from("org_roles").select("title, organizations(name)").eq("id", inv.org_role_id).single();
    const orgName = (role?.organizations as unknown as { name: string } | null)?.name || "An employer";
    const status = await sendInviteEmail({
      email: inv.email,
      org: orgName,
      note: `for an online interview for the role of ${role?.title || "the role"} (reminder: your invitation is still open)`,
      path: `/invite/${inv.token}`,
      origin,
    });
    if (status === "sent") sent += 1;
  }
  // Same daily run: reminder emails to candidates who finished an interview but haven't unlocked the report.
  const nudges = await runNudges(origin).catch((e) => ({ error: (e as Error).message }));
  return NextResponse.json({ checked: due?.length || 0, sent, nudges });
}

export const GET = job("reminders", run);
