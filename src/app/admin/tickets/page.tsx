import { notFound as __nf } from "next/navigation";
import { requireAdmin as __ra } from "@/lib/admin";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { StatusBadge } from "@/components/status-badge";
import { TICKET_CATEGORIES } from "@/lib/admin";

export default async function AdminTickets({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "active" } = await searchParams;
  if (!(await __ra())) __nf();
  const admin = createAdminClient();
  let q = admin.from("support_tickets").select("id, subject, email, category, status, unread_by_admin, updated_at").order("updated_at", { ascending: false }).limit(100);
  if (status === "active") q = q.neq("status", "resolved");
  else if (status !== "all") q = q.eq("status", status);
  const { data } = await q;
  const cat = Object.fromEntries(TICKET_CATEGORIES.map((c) => [c.value, c.label]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm">
        {[["active", "Needs action"], ["open", "Open"], ["in_progress", "In progress"], ["resolved", "Resolved"], ["all", "All"]].map(([v, l]) => (
          <Link key={v} href={`/admin/tickets?status=${v}`} className={status === v ? "btn-primary !py-1.5" : "btn-ghost !py-1.5"}>{l}</Link>
        ))}
      </div>
      <div className="card divide-y divide-line !p-0">
        {!data?.length && <p className="p-5 text-sm text-muted">No tickets here.</p>}
        {data?.map((t) => (
          <Link key={t.id} href={`/admin/tickets/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-raised">
            <div>
              <p className="text-sm font-medium">{t.unread_by_admin && <span className="mr-2 text-brand">●</span>}{t.subject}</p>
              <p className="text-xs text-muted">
                {t.email} · {cat[t.category] || t.category} · {new Date(t.updated_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </div>
            <StatusBadge status={t.status} />
          </Link>
        ))}
      </div>
    </div>
  );
}
