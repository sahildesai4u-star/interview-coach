import { notFound as __nf } from "next/navigation";
import { requireAdmin as __ra } from "@/lib/admin";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { StatusBadge } from "@/components/status-badge";

const TONE: Record<string, string> = { indigo: "bg-ink", emerald: "bg-brand", violet: "bg-ink-soft", amber: "bg-accent", sky: "bg-muted", rose: "bg-pen" };
function Stat({ label, value, sub, tone = "indigo" }: { label: string; value: string | number; sub?: string; tone?: string }) {
  return (
    <div className="relative overflow-hidden rounded-[14px] border border-line bg-surface p-5 pl-6">
      <span className={`absolute inset-y-0 left-0 w-1 ${TONE[tone]}`} aria-hidden="true" />
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-2 text-3xl font-bold" style={{ fontStretch: "118%" }}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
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
    admin.from("payments").select("amount_inr, created_at, purpose").eq("status", "paid"),
    admin.from("support_tickets").select("id, subject, email, status, unread_by_admin, updated_at").neq("status", "resolved").order("updated_at", { ascending: false }).limit(6),
  ]);

  const paid = payments.data || [];
  const revenue = paid.reduce((s, p) => s + p.amount_inr, 0);
  const revenueWeek = paid.filter((p) => p.created_at >= weekAgo).reduce((s, p) => s + p.amount_inr, 0);
  const unlocks = paid.filter((p) => p.purpose === "unlock").length;
  const conv = unlocks + (unpaidDone.count ?? 0) ? Math.round((unlocks / (unlocks + (unpaidDone.count ?? 0))) * 100) : 0;
  const passes = paid.filter((p) => p.purpose === "week_pass").length;
  const certs = paid.filter((p) => p.purpose === "verified").length;
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86400000);
    const key = d.toISOString().slice(0, 10);
    return { label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), total: paid.filter((p) => p.created_at.slice(0, 10) === key).reduce((s, p) => s + p.amount_inr, 0) };
  });
  const peak = Math.max(1, ...days.map((d) => d.total));
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Revenue (all time)" value={inr(revenue)} sub={`${inr(revenueWeek)} in the last 7 days · ${paid.length} payments`} tone="emerald" />
        <Stat label="Customers" value={Math.max(0, (users.count ?? 0) - (employerAccounts.count ?? 0))} sub={`+${usersToday.count ?? 0} today`} tone="indigo" />
        <Stat label="Interviews" value={ivAll.count ?? 0} sub={`${ivToday.count ?? 0} today · ${ivDone.count ?? 0} finished`} tone="violet" />
        <Stat label="Report unlock rate" value={`${conv}%`} sub={`${unlocks} unlocked · ${unpaidDone.count ?? 0} finished but not paid`} tone="amber" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card">
          <div className="flex items-baseline justify-between"><h2 className="font-serif text-xl font-bold">Revenue, last 14 days</h2><span className="text-sm text-muted">{inr(days.reduce((s, d) => s + d.total, 0))}</span></div>
          <div className="mt-6 flex h-40 gap-1.5" role="img" aria-label={`Revenue per day, ${days[0].label} to ${days[13].label}`}>
            {days.map((d) => (
              <div key={d.label} className="group relative flex flex-1 flex-col items-center justify-end">
                <span className="pointer-events-none absolute -top-6 hidden whitespace-nowrap rounded-md bg-ink px-2 py-0.5 text-xs text-white group-hover:block">{d.label}: {inr(d.total)}</span>
                <div className="w-full rounded-t-md bg-ink" style={{ height: `${Math.max(d.total ? 6 : 2, (d.total / peak) * 100)}%`, opacity: d.total ? 1 : 0.25 }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted"><span>{days[0].label}</span><span>{days[13].label}</span></div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Stat label="Week Passes sold" value={passes} tone="violet" />
          <Stat label="Certificates sold" value={certs} tone="sky" />
          <Stat label="Audio / video" value={`${ivAudio.count ?? 0} / ${ivVideo.count ?? 0}`} tone="indigo" />
          <Stat label="Open tickets" value={openTickets.count ?? 0} sub={process.env.RAZORPAY_KEY_ID ? "Payments live" : "Payments not set up"} tone="rose" />
        </div>
      </div>

      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold">Tickets needing attention</h2>
          <Link href="/admin/tickets" className="text-sm text-brand">All tickets</Link>
        </div>
        {!tickets.data?.length ? (
          <p className="text-sm text-muted">No open tickets.</p>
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
