import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const { level } = ctx;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Admin console</p>
          <h1 className="font-serif text-3xl font-extrabold">Proveo control centre</h1>
          <p className="text-sm text-muted">{level === "super" ? "Super admin: full access" : "Support admin: plans, team and switches are read-only"}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
