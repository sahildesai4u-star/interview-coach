import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { channelFor } from "@/lib/traffic";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";

// Cookieless page-view counter. Stores only the page, where the visit came from, device type and country.
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch/i;

export async function POST(request: Request) {
  if (!allow(`track:${clientIp(request)}`, 120, 60)) return new Response(null, { status: 204 });
  const ua = request.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return new NextResponse(null, { status: 204 });
  const b = (await request.json().catch(() => null)) as { path?: string; ref?: string; utm_source?: string; utm_medium?: string; utm_campaign?: string; landing?: boolean } | null;
  if (!b || typeof b.path !== "string" || !b.path.startsWith("/") || b.path.startsWith("/admin") || b.path.startsWith("/api")) return new NextResponse(null, { status: 204 });

  let refHost: string | null = null;
  try { refHost = b.ref ? new URL(b.ref).hostname.slice(0, 100) : null; } catch { refHost = null; }
  const clean = (v?: string) => (v ? v.toString().trim().slice(0, 60) : null);
  // Keep only the path: never query strings, which could carry personal data.
  const path = b.path.split("?")[0].split("#")[0].slice(0, 200);
  // Group private pages so no IDs are stored.
  const grouped = path.replace(/\/[0-9a-f-]{20,}(?=\/|$)/gi, "/:id");

  await createAdminClient().from("page_views").insert({
    path: grouped,
    landing: Boolean(b.landing),
    source: channelFor(b.utm_source, refHost),
    medium: clean(b.utm_medium),
    campaign: clean(b.utm_campaign),
    ref_host: refHost,
    device: /mobile|android|iphone|ipad/i.test(ua) ? "mobile" : "desktop",
    country: (request.headers.get("x-vercel-ip-country") || "").slice(0, 2) || null,
  });
  return new NextResponse(null, { status: 204 });
}
