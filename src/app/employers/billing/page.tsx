import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyOrg } from "@/lib/employers";
import { ORG_GST_PERCENT, ORG_PLANS, type OrgPlan } from "@/lib/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { billingState, fmtDate, isRecurring } from "@/lib/billing";
import { nextCharge, type BillingOrg } from "@/lib/org-billing";
import BillingActions from "./billing-actions";

// Behind sign-in by design: commercials are never shown on public pages.
export default async function BillingPage() {
  const { supabase, user, org } = await getMyOrg();
  if (!user) redirect("/login?next=/employers/billing");
  if (!org) redirect("/employers");
  const current = ORG_PLANS[org.plan as OrgPlan] || ORG_PLANS.trial;
  const trial = org.plan === "trial";
  const periodEnd = org.period_end ? new Date(org.period_end) : new Date(new Date(org.period_start).getTime() + 30 * 86400000);
  const [{ data: bill }, { data: me }] = await Promise.all([
    createAdminClient().from("org_billing_admin").select("price_override_inr, override_until").eq("org_id", org.id).maybeSingle(),
    supabase.from("org_members").select("role").eq("org_id", org.id).eq("user_id", user.id).maybeSingle(),
  ]);
  const state = billingState(org, bill?.override_until);
  const recurring = isRecurring(org.plan) && !trial;
  const payg = org.plan === "payg";
  const charge = nextCharge(org as unknown as BillingOrg, bill, { includeCurrentOverage: true });
  const canPay = payg || (recurring && org.payment_status !== "paid");
  const pending = org.pending_plan ? ORG_PLANS[org.pending_plan as OrgPlan] : null;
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
          <p className="text-xs text-muted">{trial ? `Trial ends ${periodEnd.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}` : `Month started ${new Date(org.period_start).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}`}</p>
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
      <section className="card space-y-4">
        <h2 className="font-semibold">Billing</h2>
        {recurring && (
          <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div><p className="text-xs uppercase text-muted">Next payment due</p><p className="font-medium">{fmtDate(org.period_end)}</p></div>
            <div><p className="text-xs uppercase text-muted">Payment method</p><p className="font-medium">{org.autopay ? "Autopay" : "Manual, pay on or before the due date"}</p></div>
            <div><p className="text-xs uppercase text-muted">Status</p><p className={`font-medium ${state === "overdue" ? "text-red-500" : state === "due" ? "text-amber-500" : ""}`}>{state === "overdue" ? "Overdue: new work paused" : state === "due" ? "Payment due" : org.payment_status === "paid" ? "Paid" : "OK"}</p></div>
            <div><p className="text-xs uppercase text-muted">Amount for next month</p><p className="font-medium">₹{charge.total.toLocaleString("en-IN")} <span className="text-xs text-muted">{ORG_GST_PERCENT > 0 ? "incl. GST" : "no GST charged"}{charge.overage ? ` · includes ₹${charge.overage.toLocaleString("en-IN")} extra usage` : ""}</span></p></div>
          </div>
        )}
        {state === "overdue" && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-400">Your payment is past its due date, so new CV screens and interviews are paused. Your candidates and reports are untouched. Pay below and everything resumes straight away.</p>}
        {org.cancel_at && <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-300">Cancellation requested. Your workspace works until {fmtDate(org.cancel_at)} and then closes. You can withdraw this before then.</p>}
        {pending && !org.cancel_at && <p className="rounded-xl bg-brand-dark/10 p-3 text-sm">Plan change queued: <b>{pending.label}</b> starts on {fmtDate(org.pending_effective)}.</p>}
        {payg && <p className="text-sm text-muted">Pay as you go: buy a pack of {ORG_PLANS.payg.interviews} interviews and {ORG_PLANS.payg.screens} CV screens at a time. No renewal.</p>}
        <BillingActions
          isOwner={me?.role === "owner"}
          currentPlan={org.plan as OrgPlan}
          canPay={canPay}
          payLabel={payg ? `Buy a pack · ₹${charge.total.toLocaleString("en-IN")}` : `Pay now · ₹${charge.total.toLocaleString("en-IN")}`}
          plans={(Object.keys(ORG_PLANS) as OrgPlan[]).filter((k) => ORG_PLANS[k].selfServe).map((k) => ({ key: k, label: ORG_PLANS[k].label, priceInr: ORG_PLANS[k].priceInr, period: ORG_PLANS[k].period }))}
          hasPending={Boolean(org.pending_plan)}
          cancelling={Boolean(org.cancel_at)}
          canCancel={recurring}
          autopay={org.autopay}
          canAutopay={recurring && !org.cancel_at && !org.pending_plan}
        />
        <p className="text-xs text-muted">{ORG_GST_PERCENT > 0 ? "Prices exclude GST; GST is added at payment. " : ""}Monthly plans are charged in advance. Custom plans are arranged with our team: <Link href="/support" className="text-brand">contact support</Link>.</p>
      </section>
    </div>
  );
}
