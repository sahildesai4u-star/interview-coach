"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/site-header";
import { Logo, LogoMark } from "@/components/logo";

export type Who = {
  signedIn: boolean;
  isAdmin: boolean;
  isEmployer: boolean;
  unread: number;
  initial: string;
  name: string;
  email: string;
  canChangePassword: boolean;
  adminBadges?: { tickets: number; requests: number; orgs: number };
};

type Item = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; exact?: boolean };
type Section = { label?: string; items: Item[] };

const ICONS = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  mic: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm-7 9a7 7 0 0 0 14 0M12 19v3",
  doc: "M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm7 0v5h5M9 13h6M9 17h6",
  chat: "M4 5h16v11H8l-4 4z",
  card: "M3 6h18v12H3zM3 10h18",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm-2.5-11.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14m0 3h.01",
  briefcase: "M4 7h16v12H4zM9 7V5h6v2M4 12h16",
  users: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm13 9v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  inbox: "M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z",
  tag: "M3 12V4h8l10 10-8 8zM7.5 7.5h.01",
  building: "M4 21V5l8-2v18M12 8h8v13M8 8h.01M8 12h.01M8 16h.01M16 12h.01M16 16h.01",
  toggle: "M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7zm8 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  pulse: "M3 12h4l3-8 4 16 3-8h4",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
};

function Icon({ name, className = "h-[18px] w-[18px]" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// Pages that keep the public website look (top navigation and footer), even when signed in.
const PUBLIC = ["/", "/pricing", "/interview-questions", "/about", "/contact", "/terms", "/privacy", "/refund", "/login", "/start", "/unsubscribe"];
const PUBLIC_PREFIX = ["/interview-questions/", "/start/", "/auth", "/share/", "/test/", "/invite/", "/v/"];
// Full-screen experiences: a slim bar only, so nothing distracts from the interview.
const FOCUS_PREFIX = ["/interview/", "/onboarding", "/employers/start"];

function sections(who: Who): Section[] {
  if (who.isAdmin) {
    const b = who.adminBadges || { tickets: 0, requests: 0, orgs: 0 };
    return [
      { items: [{ href: "/admin", label: "Overview", icon: "chart", exact: true }, { href: "/admin/traffic", label: "Traffic", icon: "pulse" }] },
      {
        label: "Candidates",
        items: [
          { href: "/admin/customers", label: "Accounts", icon: "users" },
          { href: "/admin/payments", label: "Payments", icon: "card" },
          { href: "/admin/tickets", label: "Tickets", icon: "inbox", badge: b.tickets },
          { href: "/admin/settings", label: "Offers", icon: "tag" },
        ],
      },
      {
        label: "Employers",
        items: [
          { href: "/admin/employers", label: "Overview", icon: "briefcase", exact: true },
          { href: "/admin/employers/requests", label: "Access requests", icon: "bolt", badge: b.requests },
          { href: "/admin/employers/orgs", label: "Organizations", icon: "building", badge: b.orgs },
          { href: "/admin/employers/plans", label: "Plan guide", icon: "list" },
        ],
      },
      {
        label: "System",
        items: [
          { href: "/admin/team", label: "Admin team", icon: "shield" },
          { href: "/admin/switches", label: "Feature switches", icon: "toggle" },
          { href: "/admin/activity", label: "Activity log", icon: "list" },
          { href: "/admin/health", label: "AI health check", icon: "pulse" },
        ],
      },
    ];
  }
  if (who.isEmployer) {
    return [
      {
        items: [
          { href: "/employers", label: "Hiring overview", icon: "briefcase", exact: true },
          { href: "/employers/roles/new", label: "New job opening", icon: "bolt" },
          { href: "/employers/team", label: "Team", icon: "users" },
          { href: "/employers/billing", label: "Plan & usage", icon: "card" },
        ],
      },
      { label: "Help", items: [{ href: "/support", label: "Support", icon: "help", badge: who.unread }] },
    ];
  }
  return [
    {
      items: [
        { href: "/dashboard", label: "Home", icon: "home", exact: true },
        { href: "/dashboard#practice", label: "Practise an interview", icon: "mic" },
        { href: "/cv", label: "CV Studio", icon: "doc" },
        { href: "/tests", label: "English test", icon: "chat" },
        { href: "/verified", label: "Proveo Verified", icon: "shield" },
      ],
    },
    {
      label: "Account",
      items: [
        { href: "/pricing", label: "Pricing & packs", icon: "card" },
        { href: "/support", label: "Support", icon: "help", badge: who.unread },
      ],
    },
  ];
}

function NavList({ who, path, onNavigate }: { who: Who; path: string; onNavigate?: () => void }) {
  const isOn = (i: Item) => {
    const href = i.href.split("#")[0];
    if (i.href.includes("#")) return false;
    return i.exact ? path === href : path === href || path.startsWith(`${href}/`);
  };
  return (
    <nav aria-label="App" className="space-y-6">
      {sections(who).map((s, idx) => (
        <div key={idx}>
          {s.label && <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted/80">{s.label}</p>}
          <ul className="space-y-0.5">
            {s.items.map((i) => {
              const on = isOn(i);
              return (
                <li key={i.href + i.label}>
                  <Link
                    href={i.href}
                    onClick={onNavigate}
                    aria-current={on ? "page" : undefined}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      on ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-muted hover:bg-white/70 hover:text-ink"
                    }`}
                  >
                    {on && <span className="absolute -left-3 top-2 bottom-2 w-1 rounded-r-full bg-brand" />}
                    <span className={`grid h-8 w-8 place-items-center rounded-lg transition ${on ? "bg-brand text-white" : "bg-raised/70 text-muted group-hover:text-brand"}`}>
                      <Icon name={i.icon} />
                    </span>
                    <span className="flex-1">{i.label}</span>
                    {!!i.badge && <span className="rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-amber-950">{i.badge}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function AccountCard({ who }: { who: Who }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      {open && (
        <div className="absolute bottom-full left-0 right-0 mb-2 overflow-hidden rounded-2xl border border-line bg-white py-1 text-sm shadow-xl shadow-indigo-950/10">
          {who.canChangePassword && <Link href="/auth/update-password" className="block px-4 py-2 hover:bg-raised">Change password</Link>}
          {!who.isAdmin && !who.isEmployer && <Link href="/onboarding" className="block px-4 py-2 hover:bg-raised">Edit profile & CV</Link>}
          <Link href="/" className="block px-4 py-2 hover:bg-raised">Proveo website</Link>
          <form action="/auth/signout" method="post" className="border-t border-line">
            <button className="block w-full px-4 py-2 text-left text-red-600 hover:bg-red-50">Sign out</button>
          </form>
        </div>
      )}
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-2.5 text-left shadow-sm transition hover:border-brand/40">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-linear-to-br from-[#6d5efc] to-brand-dark text-sm font-bold text-white">{who.initial}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{who.name || "Your account"}</span>
          <span className="block truncate text-xs text-muted">{who.isAdmin ? "Admin" : who.isEmployer ? "Employer" : who.email}</span>
        </span>
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-muted" fill="none" stroke="currentColor" strokeWidth="2"><path d="m7 15 5-5 5 5" /></svg>
      </button>
    </div>
  );
}

export default function AppShell({ who, footer, children }: { who: Who; footer: React.ReactNode; children: React.ReactNode }) {
  const path = usePathname() || "/";
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [path]);

  const isPublic = !who.signedIn || PUBLIC.includes(path) || PUBLIC_PREFIX.some((p) => path.startsWith(p));
  const isFocus = who.signedIn && FOCUS_PREFIX.some((p) => path.startsWith(p));

  if (isPublic) {
    return (
      <>
        <SiteHeader who={who} />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        {footer}
      </>
    );
  }

  if (isFocus) {
    return (
      <>
        <header className="sticky top-0 z-30 border-b border-line bg-white/80 backdrop-blur-xl print:hidden">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href={who.isEmployer ? "/employers" : "/dashboard"} aria-label="Back to home"><Logo mark="h-7 w-7" text="text-lg" /></Link>
            <Link href={who.isEmployer ? "/employers" : "/dashboard"} className="text-sm font-medium text-muted hover:text-ink">Exit to dashboard</Link>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-line bg-[#f0f2fb]/90 px-4 pb-4 pt-5 backdrop-blur-xl lg:flex print:hidden">
        <Link href="/" className="mb-7 px-2" aria-label="Proveo home"><Logo /></Link>
        <div className="-mx-1 flex-1 overflow-y-auto px-1 pl-3"><NavList who={who} path={path} /></div>
        {!who.isAdmin && !who.isEmployer && (
          <Link href="/tests" className="mb-3 block overflow-hidden rounded-2xl bg-linear-to-br from-[#1e1b4b] via-[#312e81] to-brand-dark p-4 text-white shadow-lg shadow-indigo-900/20">
            <p className="text-xs font-semibold text-emerald-300">Free once</p>
            <p className="mt-1 text-sm font-bold leading-snug">Know your spoken English band in 8 minutes</p>
            <p className="mt-2 text-xs text-white/70">Take the test →</p>
          </Link>
        )}
        <AccountCard who={who} />
      </aside>

      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white/85 px-4 backdrop-blur-xl lg:hidden print:hidden">
        <Link href="/" aria-label="Proveo home"><Logo mark="h-7 w-7" text="text-lg" /></Link>
        <button onClick={() => setDrawer(true)} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-raised">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      </header>
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <button aria-label="Close menu" className="absolute inset-0 bg-ink/30 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[280px] flex-col bg-[#f0f2fb] px-4 pb-4 pt-5 shadow-2xl">
            <div className="mb-6 flex items-center justify-between px-2"><LogoMark className="h-8 w-8" /><button onClick={() => setDrawer(false)} className="text-sm text-muted">Close</button></div>
            <div className="flex-1 overflow-y-auto pl-3"><NavList who={who} path={path} onNavigate={() => setDrawer(false)} /></div>
            <AccountCard who={who} />
          </div>
        </div>
      )}

      <main id="main" className="w-full flex-1 px-4 pb-12 pt-20 sm:px-8 lg:pl-[304px] lg:pr-10 lg:pt-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

export { Icon };
