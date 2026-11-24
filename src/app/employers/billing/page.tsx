import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyOrg } from "@/lib/employers";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";

// Behind sign-in by design: commercials are never shown on public pages.
export default async function BillingPage() {
  const { user, org } = await getMyOrg();
  if (!user) redirect("/login?next=/employers/billing");
  if (!org) redirect("/employers");
  const current = ORG_PLANS[org.plan as OrgPlan] || ORG_PLANS.trial;
  const trial = org.plan === "trial";
  const periodEnd = new Date(new Date(org.period_start).getTime() + 30 * 86400000);
  const overI = Math.max(0, org.used_interviews - org.included_interviews);
  const overS = Math.max(0, org.used_screens - org.included_screens);
  const rows = (Object.keys(ORG_PLANS) as OrgPlan[]).filter((k) => ORG_PLANS[k].selfServe || k === org.plan);

  return (
    <div className="space-y-6">
      <Link href="/employers" className="text-sm text-muted hover:text-ink">← Workspace</Link>
      <h1 className="font-serif text-3xl font-semibold">Plan &amp; usage</h1>

      <section className="card grid gap-6 sm:grid-cols-3">
        <div>
          <p className="text-sm text-muted">Current plan</p>
          <p className="font-serif text-2xl font-semibold">{current.label}</p>
          <p className="text-xs text-muted">{trial ? `Trial ends ${periodEnd.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}` : `Period started ${new Date(org.period_start).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}`}</p>
        </div>
        <div>
          <p className="text-sm text-muted">AI interviews</p>
          <p className="font-serif text-2xl font-semibold">{org.used_interviews} <span className="text-base text-muted">/ {org.included_interviews}</span></p>
          {overI > 0 && <p className="text-xs text-amber-700">{overI} overage × ₹{current.overInterview} = ₹{(overI * current.overInterview).toLocaleString("en-IN")}</p>}
        </div>
        <div>
          <p className="text-sm text-muted">CV screens</p>
          <p className="font-serif text-2xl font-semibold">{org.used_screens} <span className="text-base text-muted">/ {org.included_screens}</span></p>
          {overS > 0 && <p className="text-xs text-amber-700">{overS} overage × ₹{current.overScreen} = ₹{(overS * current.overScreen).toLocaleString("en-IN")}</p>}
        </div>
      </section>

      <section className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase text-muted">
              <th className="px-5 py-3 font-semibold">Plan</th>
              <th className="px-3 py-3 font-semibold">Price</th>
              <th className="px-3 py-3 font-semibold">AI interviews</th>
              <th className="px-3 py-3 font-semibold">CV screens</th>
              <th className="px-5 py-3 font-semibold">Extra usage</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((k) => {
              const p = ORG_PLANS[k];
              return (
                <tr key={k} className={`border-b border-line last:border-0 ${k === org.plan ? "bg-brand-dark/10" : ""}`}>
                  <td className="px-5 py-3 font-semibold">{p.label}{k === org.plan && <span className="chip ml-2 !bg-brand-dark !text-white">Current</span>}</td>
                  <td className="px-3 py-3">{p.priceInr ? `₹${p.priceInr.toLocaleString("en-IN")}` : "Free"} <span className="text-muted">/ {p.period}</span></td>
                  <td className="px-3 py-3">{p.interviews}</td>
                  <td className="px-3 py-3">{p.screens.toLocaleString("en-IN")}</td>
                  <td className="px-5 py-3 text-muted">{p.overInterview ? `₹${p.overInterview} per interview · ₹${p.overScreen} per CV` : "—"}</td>
                </tr>
              );
            })}
            <tr>
              <td className="px-5 py-3 font-semibold">Enterprise</td>
              <td className="px-3 py-3 text-muted" colSpan={4}>Custom volumes, SSO and invoicing. Contact us.</td>
            </tr>
          </tbody>
        </table>
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/support" className="btn-primary">Change plan</Link>
        <p className="text-sm text-muted">Prices exclude GST. Plan changes are set up by our team, usually the same day.</p>
      </div>
    </div>
  );
}
