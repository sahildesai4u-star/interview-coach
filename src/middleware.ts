import { NextResponse, type NextRequest } from "next/server";
import { wayFor } from "./lib/hosts";
const ROOT = (process.env.CLINICS_ROOT || "proveo.in").toLowerCase(), APP = (process.env.CLINICS_APP_HOST || ROOT).toLowerCase(), PREVIEW = (process.env.PLACE || process.env.VERCEL_ENV) !== "production";
export function middleware(req: NextRequest) {
  const way = wayFor(req.headers.get("x-forwarded-host") || req.headers.get("host") || "", req.nextUrl.pathname, req.nextUrl.search, { root: ROOT, app: APP, preview: PREVIEW });
  if (way.go === "away") return NextResponse.redirect(way.to, 308);
  if (way.go === "none") return new NextResponse("Not found", { status: 404 });
  if (way.go === "show") { const u = req.nextUrl.clone(); u.pathname = way.path; return NextResponse.rewrite(u); }
  return NextResponse.next();
}
// Payment and mail notices for the interview site pass through untouched: see lib/moved.ts.
export const config = { runtime: "nodejs", matcher: ["/((?!_next/|favicon.svg|api/webhooks/|api/inbound/).*)"] };
