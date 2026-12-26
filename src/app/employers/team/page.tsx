import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyOrg } from "@/lib/employers";
import { createAdminClient } from "@/lib/supabase/admin";
import { seatInfo } from "@/lib/orgs";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import TeamForm from "./team-form";

export const metadata = { title: "Team · Proveo" };

// The people who can work in this workspace at the same time. Larger plans allow several HR logins.
export default async function TeamPage() {
  const { supabase, user, org } = await getMyOrg();
  if (!user) redirect("/login?next=/employers/team");
  if (!org) redirect("/employers");
  const admin = createAdminClient();
  const [{ data: members }, { data: pending }, seats] = await Promise.all([
    supabase.from("org_members").select("user_id, role").eq("org_id", org.id),
    admin.from("org_pending_members").select("id, email").eq("org_id", org.id),
    seatInfo(admin, org.id, org.plan),
  ]);
  const ids = (members || []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await admin.from("profiles").select("id, email").in("id", ids) : { data: [] };
  const rows = (members || []).map((m) => ({ ...m, email: (profiles || []).find((p) => p.id === m.user_id)?.email || null }));
  const me = rows.find((m) => m.user_id === user.id);
  const plan = ORG_PLANS[org.plan as OrgPlan] || ORG_PLANS.trial;
  const full = seats.used >= seats.limit;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/employers" className="text-sm text-muted hover:text-ink">← Workspace</Link>
      <div>
        <h1 className="text-3xl font-bold sm:text-[2.1rem]">Your team</h1>
        <p className="text-sm text-muted">{seats.used} of {seats.limit} HR login{seats.limit === 1 ? "" : "s"} used on the {plan.label} plan. Everyone you add works in the same workspace at the same time and sees the same roles and candidates.</p>
      </div>
      <section className="card">
        <TeamForm isOwner={me?.role === "owner"} full={full} members={rows} pending={pending || []} meId={user.id} />
        {full && me?.role === "owner" && (
          <p className="mt-3 rounded-xl bg-brand-dark/10 p-3 text-sm">
            {seats.limit === 1 ? <>Your plan is single-user. <Link href="/employers/billing" className="font-semibold text-brand">Change to Growth</Link> to add HR colleagues.</> : <>You&apos;ve used all your logins. <Link href="/support" className="font-semibold text-brand">Ask us</Link> if you need more.</>}
          </p>
        )}
        {me && me.role !== "owner" && <p className="mt-3 text-xs text-muted">Only the workspace owner can add or remove people.</p>}
      </section>
    </div>
  );
}
