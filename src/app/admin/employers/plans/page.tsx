import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { BILLING_GRACE_DAYS, ORG_PLANS, SEATS_NOTE, type OrgPlan } from "@/lib/config";

// Reference page for admins: what each employer plan includes and how billing works. Read-only, always in step with ORG_PLANS.
export default async function PlanGuide() {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const keys = Object.keys(ORG_PLANS) as OrgPlan[];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold">Employer plan guide</h2>
        <p className="text-sm text-muted">For admins. Prices exclude GST. Employers see their own plan only, and only after signing in.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {keys.map((k) => {
          const p = ORG_PLANS[k];
          return (
            <section key={k} className="card space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-serif text-xl font-semibold">{p.label}</h3>
                <p className="text-sm font-semibold">{p.priceInr ? `₹${p.priceInr.toLocaleString("en-IN")} / ${p.period}` : k === "enterprise" ? "Custom price" : "Free"}</p>
              </div>
              <p className="text-sm text-muted">{p.bestFor}</p>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div><dt className="text-xs uppercase text-muted">AI interviews</dt><dd className="font-medium">{p.interviews ? p.interviews : "Agreed per customer"}</dd></div>
                <div><dt className="text-xs uppercase text-muted">CV screens</dt><dd className="font-medium">{p.screens ? p.screens.toLocaleString("en-IN") : "Agreed per customer"}</dd></div>
                <div><dt className="text-xs uppercase text-muted">Extra usage</dt><dd className="font-medium">{p.overInterview ? `₹${p.overInterview}/interview · ₹${p.overScreen}/CV` : "None: stops at the limit"}</dd></div>
                <div><dt className="text-xs uppercase text-muted">HR logins</dt><dd className="font-medium">{p.seats === 1 ? "1 (single user)" : `Up to ${p.seats}`}</dd></div>
                <div><dt className="text-xs uppercase text-muted">Who can set it</dt><dd className="font-medium">{p.selfServe ? "Employer or admin" : "Admin only"}</dd></div>
                <div><dt className="text-xs uppercase text-muted">Renews</dt><dd className="font-medium">{p.period === "month" ? "Monthly, charged in advance" : p.period === "one-off" ? "No renewal" : p.period === "30 days" ? "Ends after 30 days" : "As agreed"}</dd></div>
              </dl>
            </section>
          );
        })}
      </div>

      <section className="card space-y-4 text-sm">
        <h3 className="font-semibold">How billing works</h3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>Charged in advance.</b> A monthly plan is paid for the month ahead. The <b>next payment due</b> date on each organization is the end of the paid month.</li>
          <li><b>Autopay or pay manually.</b> Employers can set up Razorpay autopay. Without it they must pay on or before the due date from Plan &amp; usage. Autopay needs Razorpay Subscriptions to be enabled on our account.</li>
          <li><b>If a payment is missed.</b> There is a {BILLING_GRACE_DAYS}-day grace period. After that the workspace can&apos;t start new CV screens or interviews until it pays. Existing candidates, reports and share links stay available.</li>
          <li><b>Extra usage</b> beyond the allowance is counted and added to the next payment at the rates above.</li>
          <li><b>Plan changes</b> take effect at the next billing date. An employer asks from Help &amp; support and the plan is queued automatically, even if nobody opens the ticket. The ticket lets you offer a retention deal or resolve it. Admins can also change a plan and choose the effective date.</li>
          <li><b>Cancellation</b> is raised as a ticket. Access continues to the end of the month already paid, with no refund of that month. Before or after that date you can try to retain them, then activate or deactivate the account.</li>
          <li><b>Billing override</b> (super admin only) keeps a workspace working past an unpaid date for a chosen period, or sets a custom price. Employers never see overrides or the reason.</li>
          <li><b>HR logins.</b> {SEATS_NOTE} A super admin can raise the limit for one workspace.</li>
          <li><b>Trial</b> runs for 30 days or until the screens are used, whichever comes first. It has no billing.</li>
        </ul>
        <p className="text-xs text-muted">Plan names, prices and allowances come from the same settings the employer sees, so this page is always current. <Link href="/admin/employers/orgs" className="text-brand">Back to organizations</Link></p>
      </section>
    </div>
  );
}
