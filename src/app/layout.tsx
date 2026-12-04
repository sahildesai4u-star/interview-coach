import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import Link from "next/link";
import "./globals.css";
import { APP_NAME } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import AppShell, { type Who } from "@/components/app-shell";
import VisitTracker from "@/components/visit-tracker";
import { createAdminClient } from "@/lib/supabase/admin";
import { Logo } from "@/components/logo";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
const DESC = "Practise real interviews with AI feedback and take a spoken English test, or screen, test and interview candidates fairly at scale.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${APP_NAME} — AI mock interviews, English test and hiring`, template: `%s` },
  description: DESC,
  applicationName: APP_NAME,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: APP_NAME, url: SITE, title: `${APP_NAME} — Prove you're ready. Hire with proof.`, description: DESC, locale: "en_IN" },
  twitter: { card: "summary_large_image", title: `${APP_NAME} — Prove you're ready. Hire with proof.`, description: DESC },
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
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-brand-dark focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <VisitTracker signedIn={who.signedIn} />
        <AppShell who={who} footer={
          <footer className="mt-16 border-t border-line bg-white/70 backdrop-blur print:hidden">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-4">
            <div className="sm:col-span-2">
              <Logo />
              <p className="mt-2 max-w-sm text-muted">Prove you&apos;re ready. Hire with proof. AI interview practice and spoken English tests for candidates, and fair, fast screening for employers.</p>
            </div>
            <nav aria-label="Candidates" className="space-y-2">
              <p className="font-semibold">Candidates</p>
              <Link href="/start/practice" className="block text-muted hover:text-ink">Practise an interview</Link>
              <Link href="/start/typing-test" className="block text-muted hover:text-ink">Typing test</Link>
              <Link href="/start/cv-studio" className="block text-muted hover:text-ink">CV Studio</Link>
              <Link href="/pricing" className="block text-muted hover:text-ink">Pricing</Link>
              <Link href="/interview-questions" className="block text-muted hover:text-ink">Interview questions</Link>
            </nav>
            <nav aria-label="Company" className="space-y-2">
              <p className="font-semibold">Company</p>
              <Link href="/?for=employers" className="block text-muted hover:text-ink">For employers</Link>
              <Link href="/about" className="block text-muted hover:text-ink">About</Link>
              <Link href="/contact" className="block text-muted hover:text-ink">Contact</Link>
              <Link href="/support" className="block text-muted hover:text-ink">Help &amp; support</Link>
            </nav>
          </div>
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 border-t border-line px-4 py-5 text-xs text-muted">
            <p>© {new Date().getFullYear()} {APP_NAME}. AI feedback is guidance, not a hiring decision.</p>
            <nav aria-label="Legal" className="flex flex-wrap gap-4">
              <Link href="/terms" className="hover:text-ink">Terms</Link>
              <Link href="/privacy" className="hover:text-ink">Privacy</Link>
              <Link href="/refund" className="hover:text-ink">Refunds</Link>
            </nav>
          </div>
        </footer>
        }>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
