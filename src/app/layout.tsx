import type { Metadata } from "next";
import "@fontsource-variable/anek-latin/standard.css";
import "@fontsource/kalam/latin-400.css";
import "./globals.css";
import { APP_NAME } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import SiteFooter from "@/components/site-footer";
import AppShell, { type Who } from "@/components/app-shell";
import VisitTracker from "@/components/visit-tracker";
import AdTags from "@/components/ad-tags";
import { createAdminClient } from "@/lib/supabase/admin";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
const DESC = "Practise real interviews with AI feedback and take a spoken English test, or screen, test and interview candidates fairly at scale.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${APP_NAME}: AI mock interviews, English test and hiring`, template: `%s` },
  description: DESC,
  applicationName: APP_NAME,
  // "./" is the page's own address, so each page can appear in Google as itself (not as a copy of the home page).
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: APP_NAME, url: SITE, title: `${APP_NAME}: Prove you're ready. Hire with proof.`, description: DESC, locale: "en_IN" },
  twitter: { card: "summary_large_image", title: `${APP_NAME}: Prove you're ready. Hire with proof.`, description: DESC },
  // Google Search Console ownership check: set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION to the code Search Console gives.
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION.trim() } } : {}),
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Header only: read the session from the cookie (no network call). Pages and APIs still verify the user properly.
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;
  const [{ data: me }, { count: unread }, { count: orgCount }] = user
    ? await Promise.all([
        supabase.from("profiles").select("is_admin, full_name").eq("id", user.id).maybeSingle(),
        supabase.from("support_tickets").select("id", { count: "exact", head: true }).eq("unread_by_user", true),
        supabase.from("org_members").select("id", { count: "exact", head: true }), // RLS: only your own organization's rows
      ])
    : [{ data: null }, { count: 0 }, { count: 0 }];

  let adminBadges: Who["adminBadges"];
  if (me?.is_admin) {
    const svc = createAdminClient();
    const head = { count: "exact" as const, head: true };
    const [t, r, o] = await Promise.all([
      svc.from("support_tickets").select("id", head).eq("unread_by_admin", true).neq("status", "resolved"),
      svc.from("employer_requests").select("id", head).eq("status", "new"),
      svc.from("organizations").select("id", head).eq("status", "pending"),
    ]);
    adminBadges = { tickets: t.count || 0, requests: r.count || 0, orgs: o.count || 0 };
  }

  const who: Who = {
    adminBadges,
    name: me?.full_name || "",
    email: user?.email || "",
    signedIn: Boolean(user),
    isAdmin: Boolean(me?.is_admin),
    isEmployer: !me?.is_admin && (orgCount || 0) > 0,
    unread: unread || 0,
    // Google / Microsoft sign-ins have no password to change; only accounts with an email identity do.
    canChangePassword: Array.isArray(user?.app_metadata?.providers) ? (user!.app_metadata.providers as string[]).includes("email") : user?.app_metadata?.provider === "email",
    initial: ((me?.full_name || user?.email || "?").trim()[0] || "?").toUpperCase(),
  };

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[10px] focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <VisitTracker signedIn={who.signedIn} />
        {!who.isAdmin && <AdTags />}
        <AppShell who={who} footer={<SiteFooter />}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
