import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import RequestCard from "./request-card";

const FILTERS = [
  { id: "open", label: "Open" },
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "in_discussion", label: "In discussion" },
  { id: "approved", label: "Approved" },
  { id: "not_going_ahead", label: "Not going ahead" },
  { id: "all", label: "All" },
];

export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const status = (await searchParams).status || "open";
  let q = ctx.admin.from("employer_requests").select("*").order("created_at", { ascending: false }).limit(100);
  if (status === "open") q = q.in("status", ["new", "contacted", "in_discussion"]);
  else if (status !== "all") q = q.eq("status", status);
  const { data } = await q;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <Link key={f.id} href={`/admin/employers/requests?status=${f.id}`} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${status === f.id ? "bg-ink text-deep" : "bg-surface text-muted hover:text-ink"}`}>{f.label}</Link>
        ))}
      </div>
      {!data?.length ? <p className="card text-sm text-muted">Nothing here. Requests from the For Employers page land here.</p> : data.map((r) => <RequestCard key={r.id} r={r} isSuper={ctx.level === "super"} />)}
    </div>
  );
}
