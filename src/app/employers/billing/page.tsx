import { Meter, PageHeader } from "@/components/ui";
import PayButton from "@/components/pay-button";
import { ANNUAL_MONTHS_CHARGED, ORG_DAILY_TEST_CAP, TEST_PACK } from "@/lib/config";
import { trialEndsAt } from "@/lib/orgs";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyOrg } from "@/lib/employers";
import { ORG_GST_PERCENT, ORG_PLANS, type OrgPlan } from "@/lib/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { billingState, fmtDate, isRecurring } from "@/lib/billing";
import { chargeTarget, nextCharge, startsOnPayment, type BillingOrg } from "@/lib/org-billing";
import BillingActions from "./billing-actions";
import { outstandingExtra, BILL_DAYS_BEFORE } from "@/lib/org-bills";

export const metadata = { title: "Plan and billing · Proveo" };

// Behind sign-in by design: commercials are never shown on public pages.
export default async function BillingPage() {
  const { supabase, user, org } = await getMyOrg();
  if (!user) redirect("/login?next=/employers/billing");
  if (!org) redirect("/employers");
  const current = ORG_PLANS[org.plan as OrgPlan] || ORG_PLANS.trial;
  const trial = org.plan === "trial";
  const periodEnd = trialEndsAt(org);
  const [{ data: bill }, { data: me }, { data: bills }] = await Promise.all([
    createAdminClient().from("org_billing_admin").select("price_override_inr, override_until").eq("org_id", org.id).maybeSingle(),
    supabase.from("org_members").select("role").eq("org_id", org.id).eq("user_id", user.id).maybeSingle(),
    supabase.from("org_bills").select("id, period_end, plan, plan_inr, plan_gst_inr, extra_inr, extra_gst_inr, total_inr, usage, status, created_at").eq("org_id", org.id).order("period_end", { ascending: false }).limit(6),
  ]);
  const extraOwed = outstandingExtra(org as unknown as BillingOrg);
  const state = billingState(org, bill?.override_until);
  const recurring = isRecurring(org.plan) && !trial;
  const target = chargeTarget(org as unknown as BillingOrg);
  const payg = target.plan === "payg";
  const waitsForPayment = Boolean(org.pending_plan) && startsOnPayment(org.plan);
  const charge = nextCharge(org as unknown as BillingOrg, bill, { includeCurrentOverage: recurring });
  const canPay = payg || waitsForPayment || (recurring && org.payment_status !== "paid");
  const pending = org.pending_plan ? ORG_PLANS[org.pending_plan as OrgPlan] : null;
  const overI = Math.max(0, org.used_interviews - org.included_interviews);
  const overS = Math.max(0, org.used_screens - org.included_screens);
  const countsTests = org.plan === "trial" || org.plan === "tests";
  const rows = (Object.keys(ORG_PLANS) as OrgPlan[]).filter((k) => ORG_PLANS[k].selfServe || k === org.plan);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Plan & usage" title={`${current.label} plan`} sub={trial ? `Trial ends ${periodEnd.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}` : `Period started ${new Date(org.period_start).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}`} actions={<Link href="/pricing?for=employers" className="btn-ghost">Compare plans</Link>} />

      <section className="grid gap-4 md:grid-cols-3">
        <div className="card"><Meter label="AI interviews" used={org.used_interviews} included={org.included_interviews} note={overI > 0 ? `${overI} extra × ₹${current.overInterview} = ₹${(overI * current.overInterview).toLocaleString("en-IN")}` : undefined} /></div>
        <div className="card"><Meter label="CV screens" used={org.used_screens} included={org.included_screens} note={overS > 0 ? `${overS} extra × ₹${current.overScreen} = ₹${(overS * current.overScreen).toLocaleString("en-IN")}` : undefined} /></div>
        <div className="card">
          {countsTests ? <Meter label="Tests" used={org.used_tests} included={org.included_tests} /> : <><p className="text-sm font-medium">Tests</p><p className="mt-2 font-serif text-xl font-bold">Included</p><p className="text-xs text-muted">Up to {ORG_DAILY_TEST_CAP} a day</p></>}
          {countsTests && me?.role === "owner" && <PayButton body={{ testPack: true }} label={`+${TEST_PACK.tests} tests · ₹${TEST_PACK.priceInr}`} orderUrl="/api/employers/billing/pay" verifyUrl="/api/employers/billing/verify" className="btn-ghost mt-3 w-full !py-2 text-xs" />}
        </div>
      </section>

      <section className="relative overflow-x-auto rounded-[14px] border border-line bg-white shadow-sm">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-deep/60 text-xs text-muted">
              <th className="px-5 py-3 font-semibold">Plan</th>
              <th className="px-3 py-3 font-semibold">Price</th>
              <th className="px-3 py-3 font-semibold">AI interviews</th>
              <th className="px-3 py-3 font-semibold">CV screens</th>
              <th className="px-3 py-3 font-semibold">Tests</th>
              <th className="px-5 py-3 font-semibold">Extra usage</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((k) => {
              const p = ORG_PLANS[k];
              return (
                <tr key={k} className={`border-b border-line last:border-0 ${k === org.plan ? "bg-brand/5" : ""}`}>
                  <td className="px-5 py-3 font-semibold">{p.label}{k === org.plan && <span className="chip ml-2 !bg-brand !text-white">Current</span>}</td>
                  <td className="px-3 py-3">{p.priceInr ? `₹${p.priceInr.toLocaleString("en-IN")}` : "Free"} <span className="text-muted">/ {p.period}</span></td>
                  <td className="px-3 py-3">{p.interviews || "–"}</td>
                  <td className="px-3 py-3">{p.screens ? p.screens.toLocaleString("en-IN") : "–"}</td>
                  <td className="px-3 py-3">{p.tests || "Included"}</td>
                  <td className="px-5 py-3 text-muted">{p.overInterview ? `₹${p.overInterview}/interview · ₹${p.overScreen}/CV` : "–"}</td>
                </tr>
              );
            })}
            <tr>
              <td className="px-5 py-3 font-semibold">Enterprise</td>
              <td className="px-3 py-3 text-muted" colSpan={5}>Custom volumes, SSO and invoicing. Contact us.</td>
            </tr>
          </tbody>
        </table>
      </section>
      <p className="text-xs text-muted">Prefer annual billing? Pay for {ANNUAL_MONTHS_CHARGED} months and get 12. Choose your plan, then mention annual billing in the note when you change plan, and we&apos;ll set it up.</p>
      <section className="card space-y-4">
        <h2 className="font-serif text-xl font-bold">Billing</h2>
        {recurring && (
          <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div><p className=" text-xs text-muted">Next payment due</p><p className="font-medium">{fmtDate(org.period_end)}</p></div>
            <div><p className=" text-xs text-muted">Payment method</p><p className="font-medium">{org.autopay ? "Autopay" : "Manual, pay on or before the due date"}</p></div>
            <div><p className=" text-xs text-muted">Status</p><p className={`font-medium ${state === "overdue" ? "text-red-700" : state === "due" ? "text-amber-800" : ""}`}>{state === "overdue" ? "Overdue: new work paused" : state === "due" ? "Payment due" : org.payment_status === "paid" ? "Paid" : "OK"}</p></div>
            <div><p className=" text-xs text-muted">Amount for next month</p><p className="font-medium">₹{charge.total.toLocaleString("en-IN")} <span className="text-xs text-muted">{ORG_GST_PERCENT > 0 ? "incl. GST" : "no GST charged"}{charge.overage ? ` · includes ₹${charge.overage.toLocaleString("en-IN")} extra usage` : ""}</span></p></div>
          </div>
        )}
        {state === "overdue" && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Your payment is past its due date, so new CV screens and interviews are paused. Your candidates and reports are untouched. Pay below and everything resumes straight away.</p>}
        {org.cancel_at && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Cancellation requested. Your workspace works until {fmtDate(org.cancel_at)} and then closes. You can withdraw this before then.</p>}
        {pending && !org.cancel_at && (waitsForPayment
          ? <p className="rounded-xl bg-brand/5 p-3 text-sm"><b>{pending.label}</b> is ready: it starts the moment you pay ₹{charge.total.toLocaleString("en-IN")} below. Until then you stay on {current.label}.</p>
          : <p className="rounded-xl bg-brand/5 p-3 text-sm">Plan change queued: <b>{pending.label}</b> starts on {fmtDate(org.pending_effective)}.</p>)}
        {recurring && org.autopay && <p className="text-sm text-muted">Autopay: {BILL_DAYS_BEFORE} days before each renewal we send your bill (plan + extra usage so far) by email and show it below. The renewal charge collects both. Usage after the bill date goes on next month&apos;s bill.</p>}
        {recurring && extraOwed > 0 && (org.autopay || org.payment_status === "paid") && me?.role === "owner" && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
            <span className="flex-1">Extra usage so far this month: <b>₹{extraOwed.toLocaleString("en-IN")}</b>{ORG_GST_PERCENT > 0 ? " + GST" : ""}. {org.autopay ? "It goes on your next bill, or you can pay it now." : "It's added to your next payment, or you can pay it now."}</span>
            <PayButton body={{ extraOnly: true }} label="Pay extra usage now" orderUrl="/api/employers/billing/pay" verifyUrl="/api/employers/billing/verify" className="btn-ghost !py-1.5 text-xs" />
          </div>
        )}
        {payg && <p className="text-sm text-muted">Pay as you go: buy a pack of {ORG_PLANS.payg.interviews} interviews and {ORG_PLANS.payg.screens} CV screens at a time. No renewal.</p>}
        <BillingActions
          isOwner={me?.role === "owner"}
          currentPlan={org.plan as OrgPlan}
          canPay={canPay}
          payLabel={payg ? `Buy a pack · ₹${charge.total.toLocaleString("en-IN")}` : waitsForPayment && pending ? `Start ${pending.label} · ₹${charge.total.toLocaleString("en-IN")}` : `Pay now · ₹${charge.total.toLocaleString("en-IN")}`}
          plans={(Object.keys(ORG_PLANS) as OrgPlan[]).filter((k) => ORG_PLANS[k].selfServe).map((k) => ({ key: k, label: ORG_PLANS[k].label, priceInr: ORG_PLANS[k].priceInr, period: ORG_PLANS[k].period }))}
          hasPending={Boolean(org.pending_plan)}
          cancelling={Boolean(org.cancel_at)}
          canCancel={recurring}
          autopay={org.autopay}
          canAutopay={recurring && !org.cancel_at && !org.pending_plan}
        />
        {bills && bills.length > 0 && (
          <div className="relative overflow-x-auto">
            <h3 className="mb-2 text-sm font-semibold">Bills</h3>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted"><tr><th className="py-1.5 pr-3">Charge date</th><th className="pr-3">Plan</th><th className="pr-3">Extra usage</th><th className="pr-3">Total</th><th>Status</th></tr></thead>
              <tbody>
                {bills.map((b) => (
                  <tr key={b.id} className="border-t border-line">
                    <td className="py-2 pr-3">{fmtDate(b.period_end)}</td>
                    <td className="pr-3">₹{(b.plan_inr + b.plan_gst_inr).toLocaleString("en-IN")}</td>
                    <td className="pr-3">{b.extra_inr ? `₹${(b.extra_inr + b.extra_gst_inr).toLocaleString("en-IN")}` : "None"}</td>
                    <td className="pr-3 font-medium">₹{b.total_inr.toLocaleString("en-IN")}</td>
                    <td>{b.status === "paid" ? "Paid" : b.status === "failed" ? "Not charged" : b.status === "pay_extra" ? "Pay extra online" : "Will be charged"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-muted">{ORG_GST_PERCENT > 0 ? "Prices exclude GST; GST is added at payment. " : ""}Monthly plans are charged in advance. Custom plans are arranged with our team: <Link href="/support" className="text-brand">contact support</Link>.</p>
      </section>
    </div>
  );
}
