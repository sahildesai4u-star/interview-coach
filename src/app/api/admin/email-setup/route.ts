import { NextResponse } from "next/server";
import { requireAdmin, logAdminAction } from "@/lib/admin";
import { INBOUND_DOMAIN } from "@/lib/ticket-mail";

// Super admin only: registers (once) the Brevo inbound webhook that turns emails into tickets.
export async function POST() {
  const ctx = await requireAdmin();
  if (!ctx || ctx.level !== "super") return NextResponse.json({ error: "Super admins only." }, { status: 403 });
  const key = (process.env.BREVO_API_KEY || "").trim();
  const secret = (process.env.INBOUND_EMAIL_SECRET || "").trim();
  if (!key || !secret) return NextResponse.json({ error: "Add BREVO_API_KEY and INBOUND_EMAIL_SECRET in Vercel first." }, { status: 400 });
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
  const url = `${site}/api/inbound/email?key=${encodeURIComponent(secret)}`;
  const headers = { "content-type": "application/json", accept: "application/json", "api-key": key };

  const list = await fetch("https://api.brevo.com/v3/webhooks?type=inbound", { headers });
  const existing = list.ok ? ((await list.json()) as { webhooks?: { id: number; url: string; domain?: string }[] }).webhooks || [] : [];
  if (existing.some((w) => w.url === url)) return NextResponse.json({ ok: true, message: "Already set up." });

  const res = await fetch("https://api.brevo.com/v3/webhooks", {
    method: "POST",
    headers,
    body: JSON.stringify({ type: "inbound", events: ["inboundEmailProcessed"], url, domain: INBOUND_DOMAIN, description: "Proveo support tickets by email" }),
  });
  const body = await res.text();
  if (!res.ok) return NextResponse.json({ error: `Brevo said: ${body.slice(0, 300)}` }, { status: 502 });
  await logAdminAction(ctx.admin, { adminId: ctx.user.id, action: "email_inbound_setup", details: { domain: INBOUND_DOMAIN } });
  return NextResponse.json({ ok: true, message: "Inbound email is connected." });
}
