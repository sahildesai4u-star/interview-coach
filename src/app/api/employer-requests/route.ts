import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isOn } from "@/lib/switches";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

// Public "Request access" form for employers. Creates a request for an admin to review (no organization yet).
export async function POST(request: Request) {
  if (!allow(`req:${clientIp(request)}`, 5, 600)) return tooMany();
  if (!(await isOn("employer_requests"))) return NextResponse.json({ error: "We're not taking new requests right now." }, { status: 503 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (clip(b.website, 200)) return NextResponse.json({ ok: true }); // spam trap filled: pretend success

  const row = {
    company: clip(b.company, 150),
    contact_name: clip(b.contact_name, 100),
    email: clip(b.email, 200).toLowerCase(),
    phone: clip(b.phone, 20) || null,
    team_size: clip(b.team_size, 40) || null,
    hiring_volume: clip(b.hiring_volume, 40) || null,
    message: clip(b.message, 1500) || null,
  };
  if (!row.company || !row.contact_name) return NextResponse.json({ error: "Please add your company and your name." }, { status: 400 });
  if (!EMAIL_RE.test(row.email)) return NextResponse.json({ error: "Please enter a valid work email." }, { status: 400 });

  const admin = createAdminClient();
  const since = new Date(Date.now() - 86400000).toISOString();
  const { count } = await admin.from("employer_requests").select("id", { count: "exact", head: true }).eq("email", row.email).gte("created_at", since);
  if ((count || 0) >= 3) return NextResponse.json({ ok: true }); // already received today

  const { error } = await admin.from("employer_requests").insert(row);
  if (error) {
    console.error("Employer request failed", error.message);
    return NextResponse.json({ error: "Couldn't send your request. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
