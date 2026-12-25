import { notFound as __nf } from "next/navigation";
import { requireAdmin as __ra } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminPayments() {
  if (!(await __ra())) __nf();
  const admin = createAdminClient();
  const { data } = await admin
    .from("payments")
    .select("id, user_id, amount_inr, status, purpose, provider_order_id, provider_payment_id, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const ids = [...new Set((data || []).map((p) => p.user_id))];
  const { data: people } = ids.length ? await admin.from("profiles").select("id, email").in("id", ids) : { data: [] };
  const emails = Object.fromEntries((people || []).map((p) => [p.id, p.email]));

  return (
    <div className="relative card overflow-x-auto !p-0">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th className="px-4 py-3">Date</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">For</th>
            <th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Razorpay payment ID</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {!data?.length && <tr><td className="px-4 py-5 text-muted" colSpan={6}>No payments yet.</td></tr>}
          {data?.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-2.5 text-xs">{new Date(p.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
              <td className="px-4 py-2.5 text-xs">{emails[p.user_id] || "–"}</td>
              <td className="px-4 py-2.5 text-xs">{p.purpose}</td>
              <td className="px-4 py-2.5 font-semibold">₹{p.amount_inr}</td>
              <td className={`px-4 py-2.5 text-xs font-semibold ${p.status === "paid" ? "text-emerald-700" : "text-muted"}`}>{p.status === "created" ? "started, not paid" : p.status}</td>
              <td className="px-4 py-2.5 font-mono text-xs">{p.provider_payment_id || "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
