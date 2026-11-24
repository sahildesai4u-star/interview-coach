import { notFound as __nf } from "next/navigation";
import { requireAdmin as __ra } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

const LABELS: Record<string, string> = {
  grant: "Gave free interviews",
  block: "Blocked customer",
  unblock: "Unblocked customer",
  reset_identity: "Reset name lock",
  reset_cv_limit: "Reset CV limit",
  unlock_interview: "Unlocked report free",
  make_admin: "Made admin",
  remove_admin: "Removed admin",
  ticket_reply: "Replied to ticket",
  ticket_status: "Changed ticket status",
  offer_start: "Started launch offer",
  offer_stop: "Ended launch offer",
};

export default async function AdminActivity() {
  if (!(await __ra())) __nf();
  const admin = createAdminClient();
  const { data } = await admin.from("admin_actions").select("*").order("created_at", { ascending: false }).limit(100);
  const ids = [...new Set((data || []).map((a) => a.admin_id).filter(Boolean))];
  const { data: people } = ids.length ? await admin.from("profiles").select("id, email").in("id", ids) : { data: [] };
  const emails = Object.fromEntries((people || []).map((p) => [p.id, p.email]));

  return (
    <div className="card divide-y divide-line !p-0">
      {!data?.length && <p className="p-5 text-sm text-muted">No admin actions yet.</p>}
      {data?.map((a) => (
        <div key={a.id} className="px-5 py-3 text-sm">
          <p>
            <b>{LABELS[a.action] || a.action}</b>
            {a.target_email && <> · {a.target_email}</>}
            {a.details?.count && <> · {a.details.count} {a.details.mode}</>}
            {a.details?.note && <> · “{a.details.note}”</>}
          </p>
          <p className="text-xs text-muted">
            by {emails[a.admin_id] || "admin"} · {new Date(a.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
          </p>
        </div>
      ))}
    </div>
  );
}
