import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyOrg, inactiveOrgMessage } from "@/lib/employers";
import NewRoleForm from "./new-role-form";

export const metadata = { title: "New job posting · Proveo" };

export default async function NewRolePage() {
  const { user, org } = await getMyOrg();
  if (!user) redirect("/login?next=/employers/roles/new");
  if (!org) redirect("/employers");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/employers" className="text-sm text-muted hover:text-ink">← All roles</Link>
        <h1 className="mt-1 text-3xl font-bold">New job opening</h1>
        <p className="text-sm text-muted">Paste the job description, review the interview questions, then upload CVs to screen.</p>
      </div>
      {org.status !== "active" ? <div className="card text-sm">{inactiveOrgMessage(org)}</div> : <NewRoleForm />}
    </div>
  );
}
