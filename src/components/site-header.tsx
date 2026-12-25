"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";

type Who = { signedIn: boolean; isAdmin: boolean; isEmployer: boolean; unread: number; initial: string; canChangePassword: boolean };

type Item = { href: string; label: string; sub: string };
type Menu = { id: string; label: string; items: Item[]; more: { href: string; label: string }[]; cta: { href: string; label: string }; note: string };

const MENUS: Menu[] = [
  {
    id: "candidates",
    label: "Practise",
    items: [
      { href: "/gussa", label: "The Gussa Test", sub: "An angry customer is calling. Calm him down. No sign-up" },
      { href: "/start/practice", label: "Mock interview", sub: "Chat, voice or video, built from your CV and the role" },
      { href: "/start/english-test", label: "Spoken English test", sub: "8 minutes. A score out of 100 and what to work on" },
      { href: "/start/typing-test", label: "Typing test", sub: "Free. Words per minute and accuracy" },
      { href: "/start/cv-studio", label: "CV Studio", sub: "See if your CV gets past the filters, then fix it" },
    ],
    more: [
      { href: "/interview-questions", label: "Interview questions by role" },
      { href: "/pricing", label: "Pricing" },
      { href: "/support", label: "Help and support" },
    ],
    cta: { href: "/try", label: "Try 2 questions free, no sign-up" },
    note: "Your score is free on every interview.",
  },
  {
    id: "employers",
    label: "Hire",
    items: [
      { href: "/?for=employers#screen", label: "CV screening", sub: "Every CV ranked against your job description" },
      { href: "/?for=employers#tests", label: "Tests by email", sub: "Aptitude, spoken English and typing" },
      { href: "/?for=employers#interviews", label: "AI interviews", sub: "Same skill areas for everyone, comparable scores" },
      { href: "/?for=employers#board", label: "Shortlist and share", sub: "Compare candidates and send reports to managers" },
    ],
    more: [
      { href: "/pricing?for=employers", label: "Employer pricing" },
      { href: "/?for=employers#fair", label: "How we keep it fair" },
      { href: "/login?next=/employers", label: "Employer sign in" },
    ],
    cta: { href: "/start/hiring", label: "Start a 14-day free trial" },
    note: "No card needed. AI ranks; your team decides.",
  },
];

export default function SiteHeader({ who }: { who: Who }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [account, setAccount] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setOpen(null);
    setMobile(false);
    setAccount(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(null);
        setAccount(false);
        setMobile(false);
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
      window.removeEventListener("scroll", onScroll);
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
  // Signed-in people see only their own navigation; the Practise / Hire menus are for visitors.
  const links = who.isAdmin
    ? [{ href: "/admin", label: "Admin" }]
    : who.isEmployer
      ? [{ href: "/employers", label: "Workspace" }, { href: "/employers/team", label: "Team" }, { href: "/employers/billing", label: "Plan & usage" }]
      : [{ href: "/dashboard", label: "Dashboard" }, { href: "/cv", label: "CV Studio" }, { href: "/tests", label: "Tests" }, { href: "/pricing", label: "Pricing" }];
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const navLink = (on: boolean) => `relative px-3 py-2 text-[0.95rem] font-medium transition-colors ${on ? "text-ink" : "text-ink/70 hover:text-ink"}`;

  return (
    <div ref={ref} className={`sticky top-0 z-30 border-b transition-colors print:hidden ${scrolled || menu || mobile ? "border-line bg-paper/95 backdrop-blur" : "border-transparent bg-paper"}`}>
      <div className="relative mx-auto max-w-6xl px-5">
        <nav aria-label="Main" className="flex h-16 items-center gap-2">
          <Link href="/" className="mr-5 flex items-center" aria-label="Proveo home"><Logo text="text-[1.6rem]" /></Link>

          <div className="hidden items-center md:flex" onMouseLeave={() => hover(null)}>
            {!who.signedIn ? (
              <>
                {MENUS.map((m) => (
                  <button
                    key={m.id}
                    aria-expanded={open === m.id}
                    aria-controls="site-menu"
                    onMouseEnter={() => hover(m.id)}
                    onClick={() => setOpen(open === m.id ? null : m.id)}
                    className={`${navLink(open === m.id)} flex items-center gap-1`}
                  >
                    {m.label}
                    <svg viewBox="0 0 12 12" className={`h-3 w-3 transition-transform ${open === m.id ? "rotate-180" : ""}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m3 4.5 3 3 3-3" /></svg>
                  </button>
                ))}
                <Link href="/pricing" className={navLink(active("/pricing"))}>Pricing</Link>
              </>
            ) : (
              links.map((l) => (
                <Link key={l.href} href={l.href} className={navLink(active(l.href))}>
                  {l.label}
                  {active(l.href) && <span className="absolute inset-x-3 -bottom-[13px] h-[3px] rounded-full bg-accent" aria-hidden="true" />}
                </Link>
              ))
            )}
            <Link href="/support" className={navLink(active("/support"))}>
              Support
              {who.unread > 0 && <span className="absolute right-1 top-1.5 h-2 w-2 rounded-full bg-pen" aria-label="New reply" />}
            </Link>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {who.signedIn ? (
              <div className="relative">
                <button
                  onClick={() => setAccount((v) => !v)}
                  aria-expanded={account}
                  aria-label="Account menu"
                  className="grid h-9 w-9 place-items-center rounded-[10px] bg-ink text-sm font-bold text-white"
                >
                  {who.initial}
                </button>
                {account && (
                  <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-[12px] border border-line bg-surface py-1.5 text-[0.95rem] shadow-[0_18px_50px_-20px_rgba(20,33,61,0.35)]">
                    <Link href={home.href} className="block px-4 py-2 hover:bg-deep">{home.label}</Link>
                    {!who.isAdmin && !who.isEmployer && <Link href="/cv" className="block px-4 py-2 hover:bg-deep">CV Studio</Link>}
                    {!who.isAdmin && !who.isEmployer && <Link href="/tests" className="block px-4 py-2 hover:bg-deep">Tests</Link>}
                    {!who.isAdmin && !who.isEmployer && <Link href="/onboarding" className="block px-4 py-2 hover:bg-deep">Profile and CV</Link>}
                    {who.isEmployer && <Link href="/employers/billing" className="block px-4 py-2 hover:bg-deep">Plan &amp; usage</Link>}
                    <Link href="/support" className="block px-4 py-2 hover:bg-deep">Help and support</Link>
                    {who.canChangePassword && <Link href="/auth/update-password" className="block px-4 py-2 hover:bg-deep">Change password</Link>}
                    <form action="/auth/signout" method="post" className="mt-1 border-t border-line pt-1">
                      <button className="block w-full px-4 py-2 text-left text-muted hover:bg-deep hover:text-ink">Sign out</button>
                    </form>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login" className="hidden px-3 py-2 text-[0.95rem] font-medium text-ink/80 hover:text-ink sm:block">Sign in</Link>
                <Link href="/start" className="btn-primary !px-4 !py-2">Get started</Link>
              </>
            )}
            <button className="grid h-10 w-10 place-items-center rounded-[10px] hover:bg-deep md:hidden" aria-label="Menu" aria-expanded={mobile} onClick={() => setMobile((v) => !v)}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={mobile ? "M6 6l12 12M18 6L6 18" : "M4 8h16M4 16h16"} /></svg>
            </button>
          </div>
        </nav>

        {menu && (
          <div
            id="site-menu"
            onMouseEnter={() => hover(menu.id)}
            onMouseLeave={() => hover(null)}
            className="absolute inset-x-5 top-full hidden rounded-b-[14px] border border-t-0 border-line bg-surface shadow-[0_30px_60px_-30px_rgba(20,33,61,0.35)] md:block"
          >
            <div className="grid grid-cols-[1.6fr_1fr]">
              <ul className="grid grid-cols-2 gap-x-6 gap-y-1 p-6">
                {menu.items.map((t) => (
                  <li key={t.label}>
                    <Link href={t.href} className="group block rounded-[10px] px-3 py-3 hover:bg-deep">
                      <span className="font-semibold"><span className="group-hover:hl">{t.label}</span></span>
                      <span className="mt-0.5 block text-sm text-muted">{t.sub}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col justify-between border-l border-line bg-deep/50 p-6">
                <ul className="space-y-2 text-[0.95rem]">
                  {menu.more.map((l) => <li key={l.label}><Link href={l.href} className="text-muted hover:text-ink">{l.label}</Link></li>)}
                </ul>
                <div className="mt-6">
                  <p className="hand -rotate-1 text-lg text-ink/80">{menu.note}</p>
                  <Link href={menu.cta.href} className="btn-primary mt-3 w-full">{menu.cta.label}</Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {mobile && (
          <div className="absolute inset-x-0 top-full max-h-[80vh] overflow-y-auto border-b border-line bg-surface px-5 pb-5 pt-2 md:hidden">
            {!who.signedIn ? (
              MENUS.map((m) => (
                <div key={m.id} className="border-b border-line py-3">
                  <p className="pb-1 text-sm font-semibold text-muted">{m.label}</p>
                  {m.items.map((t) => (
                    <Link key={t.label} href={t.href} className="block py-2">
                      <span className="font-semibold">{t.label}</span>
                      <span className="block text-sm text-muted">{t.sub}</span>
                    </Link>
                  ))}
                  <Link href={m.cta.href} className="mt-1 block py-2 font-semibold text-brand">{m.cta.label}</Link>
                </div>
              ))
            ) : (
              <div className="space-y-1 py-2">
                {links.map((l) => <Link key={l.href} href={l.href} className="block py-2.5 font-medium">{l.label}</Link>)}
              </div>
            )}
            <div className="flex gap-2 pt-4">
              {!who.signedIn && <Link href="/login" className="btn-ghost flex-1">Sign in</Link>}
              {!who.signedIn && <Link href="/pricing" className="btn-ghost flex-1">Pricing</Link>}
              <Link href="/support" className="btn-ghost flex-1">Support</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
