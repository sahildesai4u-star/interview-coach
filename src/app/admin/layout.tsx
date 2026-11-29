import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import AdminNav from "./admin-nav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const { admin, level } = ctx;
  const head = { count: "exact" as const, head: true };
  const [tickets, requests, pendingOrgs] = await Promise.all([
    admin.from("support_tickets").select("id", head).eq("unread_by_admin", true).neq("status", "resolved"),
    admin.from("employer_requests").select("id", head).eq("status", "new"),
    admin.from("organizations").select("id", head).eq("status", "pending"),
  ]);

  const groups = [
    {
      id: "candidates",
      label: "Candidates",
      tabs: [
        { href: "/admin", label: "Overview" },
        { href: "/admin/customers", label: "Accounts" },
        { href: "/admin/payments", label: "Payments" },
        { href: "/admin/tickets", label: "Tickets", badge: tickets.count || 0 },
        { href: "/admin/settings", label: "Offers" },
      ],
    },
    {
      id: "employers",
      label: "Employers",
      tabs: [
        { href: "/admin/employers", label: "Overview" },
        { href: "/admin/employers/requests", label: "Access requests", badge: requests.count || 0 },
        { href: "/admin/employers/orgs", label: "Organizations", badge: pendingOrgs.count || 0 },
        { href: "/admin/employers/plans", label: "Plan guide" },
      ],
    },
    {
      id: "system",
      label: "System",
      tabs: [
        { href: "/admin/team", label: "Team" },
        { href: "/admin/switches", label: "Feature switches" },
        { href: "/admin/activity", label: "Activity log" },
        { href: "/admin/health", label: "AI health check" },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Admin</h1>
          <p className="text-sm text-muted">{level === "super" ? "Super admin: full access" : "Support admin: plans, team and switches are read-only"}</p>
        </div>
      </div>
      <AdminNav groups={groups} />
      {children}
    </div>
  );
}
