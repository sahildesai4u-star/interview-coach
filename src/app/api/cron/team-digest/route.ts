import { NextResponse } from "next/server";
import { mailTeam } from "@/lib/alerts";
import { cronAllowed } from "@/lib/cron";
import { job } from "@/lib/watch";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

const HOUR = 3600000;
const BATCH = 50;
const ist = (d: string) => new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

// Daily (vercel.json): one email to the team listing interviews that were started and never finished, and any sign-up
// that wasn't reported at the time (for example someone who never opened the confirmation link). No email when there is
// nothing new. Safe to call any time: each item is claimed first, so it is only ever reported once.
async function run(request: Request) {
  if (!cronAllowed(request, 4, 30)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (process.env.VERCEL_ENV === "preview") return NextResponse.json({ skipped: "preview" }); // previews share the live database

  const admin = createAdminClient();
  const now = new Date().toISOString();

  const [{ data: stuckIds, error: e1 }, { data: missedIds, error: e2 }] = await Promise.all([
    admin.from("interviews").select("id").eq("status", "in_progress").is("team_notified_at", null).lt("created_at", new Date(Date.now() - 3 * HOUR).toISOString()).limit(BATCH),
    admin.from("profiles").select("id").is("team_notified_at", null).lt("created_at", new Date(Date.now() - HOUR).toISOString()).limit(BATCH),
  ]);
  if (e1 || e2) {
    console.error("Team digest query failed", (e1 || e2)!.message);
    return NextResponse.json({ error: "Couldn't load the summary." }, { status: 500 });
  }

  const claim = (table: "interviews" | "profiles", ids: string[], columns: string) =>
    admin.from(table).update({ team_notified_at: now }).in("id", ids).is("team_notified_at", null).select(columns);
  const stuck = stuckIds?.length
    ? (((await claim("interviews", stuckIds.map((r) => r.id), "id, user_id, mode, target_role, questions, answers, created_at, scoring_at")).data || []) as unknown as {
        id: string; user_id: string; mode: string; target_role: string | null; questions: unknown[] | null; answers: Record<string, { text?: string }> | null; created_at: string; scoring_at: string | null;
      }[])
    : [];
  const missed = missedIds?.length
    ? (((await claim("profiles", missedIds.map((r) => r.id), "id, full_name, email, created_at")).data || []) as unknown as { id: string; full_name: string | null; email: string | null; created_at: string }[])
    : [];
  if (!stuck.length && !missed.length) return NextResponse.json({ unfinished: 0, signups: 0, emailed: false });

  const { data: people } = stuck.length ? await admin.from("profiles").select("id, full_name, email").in("id", stuck.map((s) => s.user_id)) : { data: [] };
  const who = new Map((people || []).map((p) => [p.id as string, `${p.full_name || "A user"} (${p.email || "no email"})`]));
  const lines: string[] = [];
  if (stuck.length) {
    lines.push("Started an interview and didn't finish:");
    for (const s of stuck) {
      const total = s.questions?.length || 0;
      const answered = Object.values(s.answers || {}).filter((a) => a?.text?.trim()).length;
      const where = !total ? "it never got its questions" : s.scoring_at ? `answered ${answered} of ${total}, and scoring didn't complete` : `answered ${answered} of ${total} questions`;
      lines.push(`- ${who.get(s.user_id) || "A user"}: ${s.mode === "text" ? "chat" : s.mode} interview${s.target_role ? ` for ${s.target_role}` : ""}, started ${ist(s.created_at)}, ${where}.`);
    }
  }
  if (missed.length) {
    lines.push("Registered, but you weren't emailed at the time (usually because they haven't opened the confirmation link):");
    for (const p of missed) lines.push(`- ${p.full_name || "A new user"} (${p.email || "no email"}), registered ${ist(p.created_at)}.`);
  }
  const parts = [stuck.length ? `${stuck.length} unfinished interview${stuck.length > 1 ? "s" : ""}` : "", missed.length ? `${missed.length} new sign-up${missed.length > 1 ? "s" : ""}` : ""].filter(Boolean);
  const emailed = await mailTeam(`Proveo daily summary: ${parts.join(" and ")}`, lines);
  if (!emailed) {
    // Hand everything back, so tomorrow's run reports it.
    if (stuck.length) await admin.from("interviews").update({ team_notified_at: null }).in("id", stuck.map((s) => s.id));
    if (missed.length) await admin.from("profiles").update({ team_notified_at: null }).in("id", missed.map((p) => p.id));
  }
  return NextResponse.json({ unfinished: stuck.length, signups: missed.length, emailed });
}

export const GET = job("team-digest", run);
