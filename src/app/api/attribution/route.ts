import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { channelFor } from "@/lib/traffic";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";

// Saves where a new account first came from (once, within two days of signing up).
export async function POST(request: Request) {
  if (!allow(`attr:${clientIp(request)}`, 20, 60)) return tooMany();
  const { user } = await getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const b = (await request.json().catch(() => ({}))) as { utm_source?: string; utm_medium?: string; utm_campaign?: string; ref?: string; landing?: string };
  const admin = createAdminClient();
  const { data: p } = await admin.from("profiles").select("signup_source, created_at").eq("id", user.id).maybeSingle();
  if (!p || p.signup_source || (p.created_at && Date.now() - new Date(p.created_at).getTime() > 2 * 86400000)) return NextResponse.json({ ok: true });
  let refHost: string | null = null;
  try { refHost = b.ref ? new URL(b.ref).hostname : null; } catch { refHost = null; }
  await admin
    .from("profiles")
    .update({
      signup_source: channelFor(b.utm_source, refHost),
      signup_medium: b.utm_medium?.toString().slice(0, 60) || null,
      signup_campaign: b.utm_campaign?.toString().slice(0, 60) || null,
      signup_landing: (b.landing || "").toString().split("?")[0].slice(0, 200) || null,
    })
    .eq("id", user.id)
    .is("signup_source", null);
  return NextResponse.json({ ok: true });
}
