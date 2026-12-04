"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { BoardArt, CameraArt, ChatArt, CvArt, MicArt, ReportArt, ScreenArt, ShieldArt } from "@/components/art";

type Who = { signedIn: boolean; isAdmin: boolean; isEmployer: boolean; unread: number; initial: string; canChangePassword: boolean };

type Tile = { href: string; label: string; sub: string; Art: (p: { className?: string }) => React.ReactNode };
type Menu = { id: string; label: string; heading: string; tiles: Tile[]; more: { href: string; label: string }[]; cta: { href: string; label: string } };

const MENUS: Menu[] = [
  {
    id: "candidates",
    label: "For Candidates",
    heading: "Practise interviews",
    tiles: [
      { href: "/start/practice", label: "Chat interview", sub: "Free", Art: ChatArt },
      { href: "/start/practice", label: "Audio interview", sub: "Speak your answers", Art: MicArt },
      { href: "/start/practice", label: "Video interview", sub: "Full mock panel", Art: CameraArt },
      { href: "/start/cv-studio", label: "CV Studio", sub: "Free ATS score", Art: CvArt },
    ],
    more: [
      { href: "/start/english-test", label: "Spoken English test" },
      { href: "/start/typing-test", label: "Typing speed test (free)" },
      { href: "/interview-questions", label: "Interview questions by role" },
      { href: "/pricing", label: "Pricing" },
      { href: "/#how", label: "How it works" },
      { href: "/support", label: "Help & support" },
    ],
    cta: { href: "/start/practice", label: "Start free practice" },
  },
  {
    id: "employers",
    label: "For Employers",
    heading: "Hire faster, fairly",
    tiles: [
      { href: "/?for=employers#screening", label: "CV screening", sub: "Rank 50 CVs in minutes", Art: ScreenArt },
      { href: "/?for=employers#interviews", label: "AI interviews", sub: "Randomised, comparable", Art: CameraArt },
      { href: "/?for=employers#board", label: "Hiring board", sub: "Shortlist and decide", Art: BoardArt },
      { href: "/?for=employers#reports", label: "Reports", sub: "Share with managers", Art: ReportArt },
    ],
    more: [
      { href: "/?for=employers#tests", label: "Aptitude, English and typing tests" },
      { href: "/?for=employers#invite", label: "Invite anyone by email" },
      { href: "/?for=employers#fair", label: "How we keep it fair" },
      { href: "/login?next=/employers", label: "Employer sign in" },
    ],
    cta: { href: "/start/hiring", label: "Start a free trial" },
  },
];

export default function SiteHeader({ who }: { who: Who }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [account, setAccount] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setOpen(null);
    setMobile(false);
    setAccount(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(null);
        setAccount(false);
      }
    }
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(null);
        setAccount(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const hover = (id: string | null) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (id) setOpen(id);
    else closeTimer.current = setTimeout(() => setOpen(null), 160);
  };

  const menu = who.signedIn ? undefined : MENUS.find((m) => m.id === open);
  const home = who.isAdmin ? { href: "/admin", label: "Admin" } : who.isEmployer ? { href: "/employers", label: "Workspace" } : { href: "/dashboard", label: "Dashboard" };
  // Signed-in people see only their own navigation. The For Candidates / For Employers / Pricing menus are for the public homepage.
  const links = who.isAdmin
    ? [{ href: "/admin", label: "Admin" }]
    : who.isEmployer
      ? [{ href: "/employers", label: "Workspace" }, { href: "/employers/team", label: "Team" }, { href: "/employers/billing", label: "Plan & usage" }]
      : [{ href: "/dashboard", label: "Dashboard" }, { href: "/cv", label: "CV Studio" }, { href: "/tests", label: "Tests" }, { href: "/pricing", label: "Pricing" }];

  return (
    <div ref={ref} className="sticky top-0 z-30 px-3 pt-3 print:hidden">
      <div className="relative mx-auto max-w-6xl">
        <nav aria-label="Main" className="flex h-14 items-center gap-1 rounded-full border border-white/70 bg-white/80 px-2 pl-3 shadow-[0_8px_30px_-12px_rgba(15,19,48,0.18)] ring-1 ring-line/60 backdrop-blur-xl">
          <Link href="/" className="mr-3 flex items-center" aria-label="Proveo home"><Logo text="text-[1.55rem]" /></Link>

          <div className="hidden items-center gap-0.5 md:flex" onMouseLeave={() => hover(null)}>
            {!who.signedIn ? (
              <>
                {MENUS.map((m) => (
                  <button
                    key={m.id}
                    aria-expanded={open === m.id}
                    aria-controls="mega-menu"
                    onMouseEnter={() => hover(m.id)}
                    onClick={() => setOpen(open === m.id ? null : m.id)}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${open === m.id ? "bg-raised text-ink" : "text-ink/85 hover:bg-raised"}`}
                  >
                    {m.label}
                  </button>
                ))}
                <Link href="/pricing" className="rounded-full px-4 py-2 text-sm font-medium text-ink/85 hover:bg-raised">Pricing</Link>
              </>
            ) : (
              links.map((l) => (
                <Link key={l.href} href={l.href} className={`rounded-full px-4 py-2 text-sm font-medium transition ${pathname === l.href || pathname.startsWith(`${l.href}/`) ? "bg-raised text-ink" : "text-ink/85 hover:bg-raised"}`}>{l.label}</Link>
              ))
            )}
            <Link href="/support" className="relative rounded-full px-4 py-2 text-sm font-medium text-ink/85 hover:bg-raised">
              Support
              {who.unread > 0 && <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-brand" aria-label="New reply" />}
            </Link>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {who.signedIn ? (
              <>
                <div className="relative">
                  <button
                    onClick={() => setAccount((v) => !v)}
                    aria-expanded={account}
                    aria-label="Account menu"
                    className="grid h-9 w-9 place-items-center rounded-full bg-linear-to-br from-[#6d5efc] to-brand-dark text-sm font-bold text-white ring-2 ring-white shadow-md shadow-indigo-600/20"
                  >
                    {who.initial}
                  </button>
                  {account && (
                    <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-line bg-surface py-1 text-sm shadow-xl shadow-indigo-950/10">
                      <Link href={home.href} className="block px-4 py-2 hover:bg-raised">{home.label}</Link>
                      {!who.isAdmin && !who.isEmployer && <Link href="/cv" className="block px-4 py-2 hover:bg-raised">CV Studio</Link>}
                      {!who.isAdmin && !who.isEmployer && <Link href="/tests" className="block px-4 py-2 hover:bg-raised">Tests</Link>}
                      {who.isEmployer && <Link href="/employers/billing" className="block px-4 py-2 hover:bg-raised">Plan &amp; usage</Link>}
                      <Link href="/support" className="block px-4 py-2 hover:bg-raised">Help &amp; support</Link>
                      {who.canChangePassword && <Link href="/auth/update-password" className="block px-4 py-2 hover:bg-raised">Change password</Link>}
                      <form action="/auth/signout" method="post" className="border-t border-line">
                        <button className="block w-full px-4 py-2 text-left text-muted hover:bg-raised hover:text-ink">Sign out</button>
                      </form>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link href="/login" className="hidden px-3 text-sm text-ink/85 hover:text-ink sm:block">Sign in</Link>
                <Link href="/start" className="btn-primary !py-1.5">Get started</Link>
              </>
            )}
            <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-raised md:hidden" aria-label="Menu" aria-expanded={mobile} onClick={() => setMobile((v) => !v)}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={mobile ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} /></svg>
            </button>
          </div>
        </nav>

        {menu && (
          <div
            id="mega-menu"
            onMouseEnter={() => hover(menu.id)}
            onMouseLeave={() => hover(null)}
            className="absolute inset-x-0 top-full mt-2 hidden rounded-[28px] border border-line bg-surface p-6 shadow-2xl shadow-indigo-950/15 md:block"
          >
            <div className="grid grid-cols-[1fr_220px] gap-8">
              <div>
                <p className="mb-3 text-sm text-muted">{menu.heading}</p>
                <div className="grid grid-cols-4 gap-3">
                  {menu.tiles.map((t) => (
                    <Link key={t.label} href={t.href} className="group overflow-hidden rounded-2xl bg-deep transition hover:bg-raised">
                      <div className="aspect-[3/2] p-2 transition group-hover:scale-[1.03]"><t.Art /></div>
                      <div className="px-3 pb-3">
                        <p className="text-sm font-semibold">{t.label}</p>
                        <p className="text-xs text-muted">{t.sub}</p>
                      </div>
                    </Link>
                  ))}
                </div>
                <Link href={menu.cta.href} className="mt-4 flex items-center justify-between rounded-2xl bg-linear-to-r from-brand-dark to-[#6d5efc] px-5 py-4 font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:brightness-110">
                  {menu.cta.label}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
              <div>
                <p className="mb-3 text-sm text-muted">Explore more</p>
                <div className="space-y-2">
                  {menu.more.map((l) => (
                    <Link key={l.label} href={l.href} className="block rounded-2xl bg-deep px-4 py-3.5 text-sm font-medium transition hover:bg-raised">{l.label}</Link>
                  ))}
                  {menu.id === "employers" && (
                    <div className="flex items-center gap-3 rounded-2xl bg-deep px-4 py-3 text-xs text-muted">
                      <span className="h-10 w-14 shrink-0"><ShieldArt /></span>
                      AI assists. Your recruiters decide.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {mobile && (
          <div className="absolute inset-x-0 top-full mt-2 space-y-4 rounded-3xl border border-line bg-surface p-4 shadow-2xl shadow-indigo-950/15 md:hidden">
            {!who.signedIn ? (
              MENUS.map((m) => (
                <div key={m.id}>
                  <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted">{m.label}</p>
                  {m.tiles.map((t) => (
                    <Link key={t.label} href={t.href} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-raised">
                      <span className="h-8 w-12 shrink-0"><t.Art /></span>
                      <span className="text-sm">{t.label}</span>
                    </Link>
                  ))}
                  <Link href={m.cta.href} className="mt-1 block rounded-xl px-2 py-2 text-sm font-semibold text-brand">{m.cta.label} →</Link>
                </div>
              ))
            ) : (
              <div className="space-y-1">
                {links.map((l) => <Link key={l.href} href={l.href} className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-raised">{l.label}</Link>)}
              </div>
            )}
            <div className="flex gap-2 border-t border-line pt-3 text-sm">
              {!who.signedIn && <Link href="/login" className="btn-ghost flex-1 !py-2">Sign in</Link>}
              {!who.signedIn && <Link href="/pricing" className="btn-ghost flex-1 !py-2">Pricing</Link>}
              <Link href="/support" className="btn-ghost flex-1 !py-2">Support</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
