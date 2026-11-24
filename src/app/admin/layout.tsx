import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/tickets", label: "Tickets" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/activity", label: "Activity log" },
  { href: "/admin/settings", label: "Offers" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Admin</h1>
        <nav className="flex flex-wrap gap-1 rounded-full border border-line bg-white p-1 text-sm">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className="rounded-full px-3 py-1.5 hover:bg-paper">{t.label}</Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}
