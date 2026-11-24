import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { AddAdmin, RemoveAdmin } from "./team-actions";

export default async function TeamPage() {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const { data } = await ctx.admin.from("profiles").select("id, email, full_name, admin_level").eq("is_admin", true).order("email");
  const isSuper = ctx.level === "super";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="card overflow-x-auto !p-0">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase text-muted">
              <th className="px-5 py-3 font-semibold">Admin</th>
              <th className="px-3 py-3 font-semibold">Level</th>
              <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {(data || []).map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0">
                <td className="px-5 py-3">{p.full_name || "—"} <span className="block text-xs text-muted">{p.email}{p.id === ctx.user.id ? " · you" : ""}</span></td>
                <td className="px-3 py-3"><span className={`chip ${p.admin_level === "super" ? "!bg-brand-dark !text-white" : ""}`}>{p.admin_level === "super" ? "Super admin" : "Support admin"}</span></td>
                <td className="px-5 py-3 text-right">{isSuper && p.id !== ctx.user.id && <RemoveAdmin userId={p.id} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <aside className="card h-fit space-y-3">
        <h2 className="font-semibold">Add an admin</h2>
        <ul className="space-y-1 text-xs text-muted">
          <li><b className="text-ink">Super admin:</b> everything, including plans, the team and feature switches.</li>
          <li><b className="text-ink">Support admin:</b> accounts, tickets, payments, access requests and members.</li>
          <li>Admins can&apos;t take interviews or belong to an employer workspace.</li>
        </ul>
        {isSuper ? <AddAdmin /> : <p className="text-sm text-muted">Only a super admin can change the team.</p>}
      </aside>
    </div>
  );
}
