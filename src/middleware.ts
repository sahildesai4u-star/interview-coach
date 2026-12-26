import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { moveOn } from "@/lib/old-address";
import { PRACTICE } from "@/lib/practice/flag";
import { HAND_ON, INTERVIEW_SITE, OLD_SITE, SITE } from "@/lib/site";

const PROTECTED = ["/dashboard", "/verified", "/onboarding", "/tests", "/interview", "/results", "/support", "/admin", "/cv", "/employers"] // /invite and /share are public on purpose;

// The employer pages moved to addresses of their own, so each page has one address in search results.
const MOVED: Record<string, string> = { "/": "/hire", "/pricing": "/hire/pricing" };

export async function middleware(request: NextRequest) {
  // A sign-in that began at interview.proveo.in comes back through proveo.in (see lib/site.ts). Hand it on with its code.
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/auth/callback" && searchParams.get(HAND_ON) === "interview" && request.headers.get("host") === new URL(OLD_SITE).host) {
    const to = new URL(`${INTERVIEW_SITE}/auth/callback${request.nextUrl.search}`);
    to.searchParams.delete(HAND_ON);
    return NextResponse.redirect(to, 307);
  }

  // Everyone else who comes to the old address is sent to the same page at the new one.
  if (SITE === INTERVIEW_SITE && request.headers.get("host") === new URL(OLD_SITE).host) {
    const next = moveOn(pathname, request.nextUrl.search);
    if (next) return NextResponse.redirect(`${INTERVIEW_SITE}${next.to}`, next.status);
  }

  const moved = MOVED[request.nextUrl.pathname];
  if (moved && request.nextUrl.searchParams.get("for") === "employers") {
    const url = request.nextUrl.clone();
    url.pathname = moved;
    url.searchParams.delete("for");
    return NextResponse.redirect(url, 308);
  }

  let response = NextResponse.next({ request });
  if (PRACTICE) return response; // made-up people and no real sign-in, so there is no session to refresh

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  if (!user && PROTECTED.some((p) => path === p || path.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Keep the page's own query (for example ?ids= on the compare page) so the visitor lands back on the same view.
    url.search = "";
    url.searchParams.set("next", path + (request.nextUrl.search || ""));
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = { runtime: "nodejs",
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/|p/|mediapipe/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
