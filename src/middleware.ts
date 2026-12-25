import { NextResponse, type NextRequest } from "next/server";

// One app, many addresses. clinics.proveo.in is the builder; any other name under proveo.in that reaches us is one clinic,
// and there only that clinic's own pages answer. Nothing of the builder can be opened on a clinic's address.
const ROOT = (process.env.CLINICS_ROOT || "proveo.in").toLowerCase();
const APP = (process.env.CLINICS_APP_HOST || `clinics.${ROOT}`).toLowerCase();
const TEST_SUFFIX = "-proveo.vercel.app";
const PREVIEW = process.env.VERCEL_ENV !== "production";

export function middleware(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").toLowerCase().replace(/:\d+$/, "");
  const path = req.nextUrl.pathname;
  const slug = host !== APP && host.endsWith(`.${ROOT}`) ? host.slice(0, -ROOT.length - 1) : PREVIEW && host.endsWith(TEST_SUFFIX) ? host.slice(0, -TEST_SUFFIX.length) : null;
  if (slug === null) {
    // Clinic pages have one address each. Under the builder's own address they show only on test copies.
    if (path.startsWith("/site/") && !PREVIEW) return NextResponse.redirect(new URL(`https://${path.split("/")[2]}.${ROOT}/${path.split("/").slice(3).join("/")}`));
    return NextResponse.next();
  }
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return new NextResponse("Not found", { status: 404 });
  const to = (p: string) => { const u = req.nextUrl.clone(); u.pathname = p; return NextResponse.rewrite(u); };
  if (path === "/") return to(`/site/${slug}`);
  if (path === "/rates") return to(`/site/${slug}/rates`);
  if (path === "/robots.txt" || path === "/sitemap.xml") return to(`/site/${slug}${path}`);
  // Test copies link to the longer form of the address too.
  if (path === `/site/${slug}` || path === `/site/${slug}/rates`) return NextResponse.next();
  if (path.startsWith("/photo/") || path === "/api/enquiry") return NextResponse.next();
  return to(`/site/${slug}/missing`);
}
export const config = { matcher: ["/((?!_next/|favicon.svg).*)"] };
