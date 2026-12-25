import { notFound as __nf } from "next/navigation";
import { requireAdmin as __ra } from "@/lib/admin";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { MODES, type InterviewMode } from "@/lib/config";
import CustomerActions from "./customer-actions";

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  if (!(await __ra())) __nf();
  const admin = createAdminClient();
  const term = q.trim().toLowerCase();

  // Employer accounts live under Admin > Employers, not here.
  const [{ data: memberRows }, { data: pendingRows }] = await Promise.all([
    admin.from("org_members").select("user_id"),
    admin.from("org_pending_members").select("email"),
  ]);
  const employerIds = new Set((memberRows || []).map((m) => m.user_id as string));
  const employerEmails = new Set((pendingRows || []).map((m) => String(m.email).toLowerCase()));
  const isEmployer = (p: { id: string; email: string | null }) => employerIds.has(p.id) || (p.email ? employerEmails.has(p.email.toLowerCase()) : false);

  const { data: rawList } = term
    ? await admin.from("profiles").select("id, email, full_name, target_role, created_at, blocked, is_admin, credits_audio, credits_video").or(`email.ilike.%${term.replace(/[%,()]/g, "")}%,full_name.ilike.%${term.replace(/[%,()]/g, "")}%`).limit(40)
    : await admin.from("profiles").select("id, email, full_name, target_role, created_at, blocked, is_admin, credits_audio, credits_video").order("created_at", { ascending: false }).limit(60);

  const list = (rawList || []).filter((p) => !isEmployer(p)).slice(0, 30);
  const employerMatch = term ? (rawList || []).find((p) => isEmployer(p)) : undefined;
  const selected = term && list?.length === 1 ? list[0] : list?.find((p) => p.email?.toLowerCase() === term);
  const detail = selected
    ? await Promise.all([
        admin.from("profiles").select("*").eq("id", selected.id).single(),
        admin.from("interviews").select("id, mode, status, overall_score, paid, price_inr, created_at").eq("user_id", selected.id).order("created_at", { ascending: false }).limit(20),
        admin.from("payments").select("amount_inr, status, purpose, provider_payment_id, created_at").eq("user_id", selected.id).order("created_at", { ascending: false }).limit(20),
      ])
    : null;

  return (
    <div className="space-y-5">
      <form className="flex gap-2">
        <input type="search" aria-label="Search customers" name="q" defaultValue={q} className="input" placeholder="Search by email or name…" />
        <button className="btn-primary">Search</button>
      </form>

      <div className="card space-y-4">
        <div>
          <h2 className="font-semibold">Give free interviews</h2>
          <p className="text-sm text-muted">Enter any customer's email (they must have signed in at least once).</p>
        </div>
        <CustomerActions mode="grant-only" defaultEmail={selected?.email || ""} />
      </div>

      {employerMatch && !selected && (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm">
          {employerMatch.email} is an employer account, so it isn&apos;t listed here. <Link href="/admin/employers/orgs" className="font-semibold text-brand">Find it under Employers → Organizations</Link>.
        </p>
      )}

      {selected && detail ? (
        <div className="card space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">{detail[0].data?.full_name || "–"}</h2>
              <p className="text-sm text-muted">{selected.email}</p>
              <p className="mt-1 text-xs">
                Locked identity: <b>{detail[0].data?.identity_name || "not set"}</b> · Target role: {detail[0].data?.target_role || "–"} · CV uploads this month: {detail[0].data?.cv_uploads_30d ?? 0}
              </p>
              <p className="text-xs">
                Credits: <b>{detail[0].data?.credits_audio} audio</b>, <b>{detail[0].data?.credits_video} video</b>
                {detail[0].data?.blocked && <b className="text-red-600"> · BLOCKED</b>}
                {detail[0].data?.is_admin && <b className="text-brand"> · ADMIN</b>}
                {" "}· Joined {new Date(selected.created_at).toLocaleDateString("en-IN")}
              </p>
            </div>
          </div>
          <CustomerActions
            mode="full"
            defaultEmail={selected.email || ""}
            blocked={Boolean(detail[0].data?.blocked)}
            isAdmin={Boolean(detail[0].data?.is_admin)}
            lockedInterviews={(detail[1].data || []).filter((i) => i.status === "completed" && i.price_inr > 0 && !i.paid).map((i) => ({ id: i.id, label: `${MODES[i.mode as InterviewMode].label} · ${new Date(i.created_at).toLocaleDateString("en-IN")}` }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-sm font-semibold">Interviews</p>
              {!detail[1].data?.length && <p className="text-xs text-muted">None yet</p>}
              {detail[1].data?.map((i) => (
                <p key={i.id} className="text-xs">
                  {new Date(i.created_at).toLocaleDateString("en-IN")} · {MODES[i.mode as InterviewMode].label} · {i.status} · {i.overall_score ?? "–"}/100 · {i.price_inr ? (i.paid ? "paid" : "unpaid") : "free"}
                </p>
              ))}
            </div>
            <div>
              <p className="mb-1 text-sm font-semibold">Payments</p>
              {!detail[2].data?.length && <p className="text-xs text-muted">None yet</p>}
              {detail[2].data?.map((p, i) => (
                <p key={i} className="text-xs">₹{p.amount_inr} · {p.purpose} · <b>{p.status}</b> · {new Date(p.created_at).toLocaleDateString("en-IN")}{p.provider_payment_id ? ` · ${p.provider_payment_id}` : ""}</p>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="card divide-y divide-line !p-0">
          {!list?.length && <p className="p-5 text-sm text-muted">No customers found.</p>}
          {list?.map((p) => (
            <Link key={p.id} href={`/admin/customers?q=${encodeURIComponent(p.email || "")}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-raised">
              <div>
                <p className="text-sm font-medium">{p.full_name || "–"} {p.is_admin && <span className="text-xs text-brand">ADMIN</span>} {p.blocked && <span className="text-xs text-red-600">BLOCKED</span>}</p>
                <p className="text-xs text-muted">{p.email} · {p.target_role || "no role yet"}</p>
              </div>
              <span className="text-xs text-muted">{p.credits_audio}A / {p.credits_video}V</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
