import { notFound as __nf } from "next/navigation";
import { requireAdmin as __ra } from "@/lib/admin";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { StatusBadge } from "@/components/status-badge";

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="card !p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}

export default async function AdminOverview() {
  if (!(await __ra())) __nf();
  const admin = createAdminClient();
  const dayAgo = new Date(Date.now() - 86400000).toISOString();
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const head = { count: "exact" as const, head: true };

  const [users, usersToday, employerAccounts, ivAll, ivToday, ivDone, ivAudio, ivVideo, unpaidDone, openTickets, payments, tickets] = await Promise.all([
    admin.from("profiles").select("id", head),
    admin.from("profiles").select("id", head).gte("created_at", dayAgo),
    admin.from("org_members").select("id", head),
    admin.from("interviews").select("id", head).is("org_id", null),
    admin.from("interviews").select("id", head).gte("created_at", dayAgo).is("org_id", null),
    admin.from("interviews").select("id", head).eq("status", "completed").is("org_id", null),
    admin.from("interviews").select("id", head).eq("mode", "audio").is("org_id", null),
    admin.from("interviews").select("id", head).eq("mode", "video").is("org_id", null),
    admin.from("interviews").select("id", head).eq("status", "completed").gt("price_inr", 0).eq("paid", false),
    admin.from("support_tickets").select("id", head).neq("status", "resolved"),
    admin.from("payments").select("amount_inr, created_at").eq("status", "paid"),
    admin.from("support_tickets").select("id, subject, email, status, unread_by_admin, updated_at").neq("status", "resolved").order("updated_at", { ascending: false }).limit(6),
  ]);

  const paid = payments.data || [];
  const revenue = paid.reduce((s, p) => s + p.amount_inr, 0);
  const revenueWeek = paid.filter((p) => p.created_at >= weekAgo).reduce((s, p) => s + p.amount_inr, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Customers" value={Math.max(0, (users.count ?? 0) - (employerAccounts.count ?? 0))} sub={`+${usersToday.count ?? 0} today`} />
        <Stat label="Interviews" value={ivAll.count ?? 0} sub={`${ivToday.count ?? 0} today · ${ivDone.count ?? 0} finished`} />
        <Stat label="Revenue (all time)" value={`₹${revenue}`} sub={`₹${revenueWeek} last 7 days · ${paid.length} payments`} />
        <Stat label="Open tickets" value={openTickets.count ?? 0} />
        <Stat label="Audio interviews" value={ivAudio.count ?? 0} />
        <Stat label="Video interviews" value={ivVideo.count ?? 0} />
        <Stat label="Finished but not paid" value={unpaidDone.count ?? 0} sub="People who saw the score but didn't unlock" />
        <Stat label="Payments mode" value={process.env.RAZORPAY_KEY_ID ? "Live" : "Not set up"} sub={process.env.DEV_FREE_UNLOCK === "true" ? "Free-unlock test mode ON" : "Free-unlock OFF"} />
      </div>

      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Tickets needing attention</h2>
          <Link href="/admin/tickets" className="text-sm text-brand">All tickets →</Link>
        </div>
        {!tickets.data?.length ? (
          <p className="text-sm text-muted">No open tickets. 🎉</p>
        ) : (
          <div className="divide-y divide-line">
            {tickets.data.map((t) => (
              <Link key={t.id} href={`/admin/tickets/${t.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-raised">
                <div>
                  <p className="text-sm font-medium">{t.unread_by_admin && <span className="mr-2 text-brand">●</span>}{t.subject}</p>
                  <p className="text-xs text-muted">{t.email}</p>
                </div>
                <StatusBadge status={t.status} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
