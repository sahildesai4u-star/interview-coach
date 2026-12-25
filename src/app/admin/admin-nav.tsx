"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import TabStrip from "@/components/tab-strip";

type Tab = { href: string; label: string; badge?: number };
type Group = { id: string; label: string; tabs: Tab[] };

export default function AdminNav({ groups }: { groups: Group[] }) {
  const path = usePathname();
  const matches = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));
  // Only the most specific matching tab is active (so /admin/employers/orgs doesn't also light up "Overview").
  const best = groups.flatMap((g) => g.tabs).filter((t) => matches(t.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const active = (href: string) => href === best;
  const current = groups.find((g) => g.tabs.some((t) => active(t.href))) || groups[0];

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Admin dashboards" className="flex w-fit gap-1 rounded-full border border-line bg-deep p-1">
        {groups.map((g) => {
          const on = g.id === current.id;
          const total = g.tabs.reduce((n, t) => n + (t.badge || 0), 0);
          return (
            <Link key={g.id} href={g.tabs[0].href} role="tab" aria-selected={on} className={`flex items-center gap-2 rounded-[10px] px-5 py-2 text-sm font-semibold transition ${on ? "bg-ink text-deep" : "text-muted hover:text-ink"}`}>
              {g.label}
              {total > 0 && <span className={`rounded-full px-1.5 text-xs ${on ? "bg-brand-dark text-white" : "bg-amber-100 text-amber-900"}`}>{total}</span>}
            </Link>
          );
        })}
      </div>
      <TabStrip label={`${current.label} sections`} className="-mx-4 px-4">
        <div className="flex w-fit gap-1 rounded-2xl border border-line bg-surface p-1.5">
          {current.tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active(t.href) ? "page" : undefined}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition ${active(t.href) ? "bg-raised text-ink" : "text-muted hover:text-ink"}`}
            >
              {t.label}
              {!!t.badge && <span className="rounded-full bg-amber-100 px-1.5 text-xs font-bold text-amber-900" aria-label={`${t.badge} need attention`}>{t.badge}</span>}
            </Link>
          ))}
        </div>
      </TabStrip>
    </div>
  );
}
