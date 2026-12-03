import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminUser } from "@/lib/admin";

// The person taking the test confirms (employer tests: consents to the notice) and the test starts.
// [id] is the secret token from the test link.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: token } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (await isAdminUser(user.id)) return NextResponse.json({ error: "Admin accounts can't take tests." }, { status: 403 });
  if (!/^[0-9a-f]{64}$/.test(token)) return NextResponse.json({ error: "This link isn't valid." }, { status: 404 });

  const admin = createAdminClient();
  const { data: a } = await admin.from("assessments").select("id, source, user_id, email, status, expires_at, consent_at, started_at").eq("token", token).maybeSingle();
  if (!a) return NextResponse.json({ error: "This link isn't valid." }, { status: 404 });
  const mine = a.user_id ? a.user_id === user.id : (a.email || "").toLowerCase() === (user.email || "").toLowerCase();
  if (!mine) return NextResponse.json({ error: "This test was sent to someone else." }, { status: 403 });
  if (a.status === "completed") return NextResponse.json({ ok: true });
  if (new Date(a.expires_at) < new Date()) return NextResponse.json({ error: "This test link has expired." }, { status: 410 });

  const body = (await request.json().catch(() => ({}))) as { consent?: boolean };
  if (a.source === "employer" && !a.consent_at && body.consent !== true) return NextResponse.json({ error: "Please read and accept the notice to continue." }, { status: 400 });

  await admin
    .from("assessments")
    .update({
      user_id: user.id,
      status: "in_progress",
      consent_at: a.consent_at || new Date().toISOString(),
      // The timer starts once: opening the test again never resets it.
      ...(a.started_at ? {} : { started_at: new Date().toISOString() }),
    })
    .eq("id", a.id)
    .neq("status", "completed");
  return NextResponse.json({ ok: true });
}
