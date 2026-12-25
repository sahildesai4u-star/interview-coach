import { NextResponse, type NextRequest } from "next/server";
const PROTECTED = ["/dashboard", "/verified", "/onboarding", "/tests", "/interview", "/results", "/support", "/admin", "/cv", "/employers"];
export function middleware(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("as");
  const as = q ?? request.cookies.get("demo_as")?.value ?? "";
  const path = request.nextUrl.pathname;
  if (!as && PROTECTED.some((p) => path === p || path.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone(); url.pathname = "/login"; url.search = ""; url.searchParams.set("next", path); return NextResponse.redirect(url);
  }
  const headers = new Headers(request.headers); headers.set("x-demo-as", as);
  const res = NextResponse.next({ request: { headers } });
  if (q !== null) res.cookies.set("demo_as", q, { path: "/" });
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|p/|mediapipe/|demo-frames|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"] };
