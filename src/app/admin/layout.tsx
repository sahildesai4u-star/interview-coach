import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Proveo", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const { level } = ctx;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-muted">Admin console</p>
          <h1 className="text-3xl font-bold">Proveo control centre</h1>
          <p className="text-sm text-muted">{level === "super" ? "Super admin: full access" : "Support admin: plans, team and switches are read-only"}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
