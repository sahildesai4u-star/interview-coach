import type { Metadata } from "next";
import "@fontsource-variable/inter";
import Link from "next/link";
import "./globals.css";
import { APP_NAME } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: `${APP_NAME} — AI mock interviews`,
  description: "Practise real interviews for your target role and get detailed AI feedback.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getUser();
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-bold">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-xs text-white">AI</span>
              {APP_NAME}
            </Link>
            <nav className="flex items-center gap-2 text-sm">
              {user ? (
                <>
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
        <footer className="mx-auto max-w-5xl space-y-2 px-4 pb-10 pt-4 text-xs text-muted">
          <nav className="flex flex-wrap gap-4">
            <Link href="/terms" className="hover:text-ink">Terms</Link>
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
            <Link href="/refund" className="hover:text-ink">Refunds</Link>
            <Link href="/contact" className="hover:text-ink">Contact</Link>
          </nav>
          <p>© {new Date().getFullYear()} {APP_NAME}. Practice tool only — feedback is AI-generated guidance, not a hiring decision.</p>
        </footer>
      </body>
    </html>
  );
}
