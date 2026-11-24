import type { Metadata } from "next";
import "@fontsource-variable/inter";
import Link from "next/link";
import "./globals.css";
import { APP_NAME } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: `${APP_NAME} — AI mock interviews`,
  description: "Practise real interviews for your target role and get detailed AI feedback.",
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
        supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle(),
        supabase.from("support_tickets").select("id", { count: "exact", head: true }).eq("unread_by_user", true),
        supabase.from("org_members").select("id", { count: "exact", head: true }), // RLS: only your own organization's rows
      ])
    : [{ data: null }, { count: 0 }, { count: 0 }];
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur print:hidden">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-bold">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-sm text-white">I</span>
              {APP_NAME}
            </Link>
            <nav className="flex items-center gap-2 text-sm">
              {user ? (
                <>
                  {me?.is_admin && <Link href="/admin" className="px-2 font-semibold text-brand">Admin</Link>}
                  {(orgCount || 0) > 0 && <Link href="/employers" className="px-2 font-semibold text-brand">Employers</Link>}
                  <Link href="/cv" className="px-2 text-muted hover:text-ink">CV Studio</Link>
                  <Link href="/support" className="relative px-2 text-muted hover:text-ink">
                    Help
                    {(unread || 0) > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500" />}
                  </Link>
                  <Link href="/dashboard" className="btn-ghost !py-1.5">Dashboard</Link>
                  <form action="/auth/signout" method="post">
                    <button className="px-2 text-muted hover:text-ink">Sign out</button>
                  </form>
                </>
              ) : (
                <Link href="/login" className="btn-primary !py-1.5">Sign in</Link>
              )}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-5xl space-y-2 px-4 pb-10 pt-4 text-xs text-muted print:hidden">
          <nav className="flex flex-wrap gap-4">
            <Link href="/about" className="hover:text-ink">About</Link>
            <Link href="/pricing" className="hover:text-ink">Pricing</Link>
            <Link href="/terms" className="hover:text-ink">Terms</Link>
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
            <Link href="/refund" className="hover:text-ink">Refunds</Link>
            <Link href="/contact" className="hover:text-ink">Contact</Link>
            <Link href="/support" className="hover:text-ink">Help &amp; support</Link>
          </nav>
          <p>© {new Date().getFullYear()} {APP_NAME}. Practice tool only — feedback is AI-generated guidance, not a hiring decision.</p>
        </footer>
      </body>
    </html>
  );
}
