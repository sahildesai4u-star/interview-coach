import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { ORG_GST_PERCENT, ORG_PLANS, type OrgPlan } from "@/lib/config";
import { computeOverage, razorpay, type BillingOrg } from "@/lib/org-billing";
import { emailConfigured, sendEmail } from "@/lib/email";
import { fmtDate } from "@/lib/billing";

type Admin = ReturnType<typeof createAdminClient>;

/** Bills are issued this many days before an autopay renewal. */
export const BILL_DAYS_BEFORE = 10;

const gst = (n: number) => Math.round((n * ORG_GST_PERCENT) / 100);
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Extra usage still owed for the current period: carried + this period's, minus what was already billed. */
export function outstandingExtra(org: Pick<BillingOrg, "plan" | "used_interviews" | "used_screens" | "included_interviews" | "included_screens" | "overage_due_inr"> & { overage_billed_inr?: number | null }) {
  return Math.max(0, org.overage_due_inr + computeOverage(org) - (org.overage_billed_inr || 0));
}

/**
 * Daily job. For each autopay workspace renewing within BILL_DAYS_BEFORE days, issue one bill for that renewal:
 * the plan amount plus extra usage up to today. The extra is added to the Razorpay subscription as an add-on, so the
 * renewal charge collects plan + extra in one payment. If Razorpay refuses the add-on (for example the mandate is on
 * UPI, which doesn't support add-ons), the bill asks the employer to pay the extra online before the renewal date.
 * Usage after the bill date goes on the next month's bill.
 */
export async function issueUpcomingBills(admin: Admin) {
  const now = Date.now();
  const horizon = new Date(now + BILL_DAYS_BEFORE * 86400000).toISOString();
  const { data: orgs } = await admin
    .from("organizations")
    .select("*")
    .eq("autopay", true)
    .not("autopay_ref", "is", null)
    .eq("status", "active")
    .gt("period_end", new Date(now).toISOString())
    .lte("period_end", horizon);
  let issued = 0;
  for (const o of (orgs || []) as (BillingOrg & { overage_billed_inr: number; autopay_ref: string; status: string })[]) {
    const { data: existing } = await admin.from("org_bills").select("id").eq("org_id", o.id).eq("period_end", o.period_end).maybeSingle();
    if (existing) continue;
    if (await issueBill(admin, o)) issued += 1;
  }
  return issued;
}

async function issueBill(admin: Admin, o: BillingOrg & { overage_billed_inr: number; autopay_ref: string }) {
  const plan = ORG_PLANS[o.plan as OrgPlan];
  if (!plan) return false;
  const { data: billRow } = await admin.from("org_billing_admin").select("price_override_inr").eq("org_id", o.id).maybeSingle();
  const planInr = billRow?.price_override_inr ?? plan.priceInr;
  const extra = outstandingExtra(o);
  const extraGst = gst(extra);
  let status: "scheduled" | "pay_extra" = "scheduled";
  let addonRef: string | null = null;

  if (extra > 0) {
    const res = await razorpay<{ id?: string; error?: { description?: string } }>(`/subscriptions/${o.autopay_ref}/addons`, {
      method: "POST",
      body: {
        item: { name: "Extra usage", amount: (extra + extraGst) * 100, currency: "INR", description: `Extra interviews and CV screens up to ${fmtDate(new Date())}` },
        quantity: 1,
      },
    });
    if (res.ok && res.data.id) {
      addonRef = res.data.id;
    } else {
      status = "pay_extra";
      console.warn("Add-on not accepted, extra to be paid online", o.id, res.status, JSON.stringify(res.data).slice(0, 200));
    }
  }

  const row = {
    org_id: o.id,
    period_end: o.period_end,
    plan: o.plan,
    plan_inr: planInr,
    plan_gst_inr: gst(planInr),
    extra_inr: extra,
    extra_gst_inr: extraGst,
    total_inr: planInr + gst(planInr) + (status === "scheduled" ? extra + extraGst : 0),
    usage: { interviews: o.used_interviews, included_interviews: o.included_interviews, screens: o.used_screens, included_screens: o.included_screens, as_of: new Date().toISOString() },
    addon_ref: addonRef,
    status,
  };
  const { data: bill, error } = await admin.from("org_bills").insert(row).select("id").single();
  if (error || !bill) {
    console.error("Saving bill failed", o.id, error?.message);
    if (addonRef) await razorpay(`/addons/${addonRef}`, { method: "DELETE" }).catch(() => null);
    return false;
  }
  // The extra now rides on the renewal charge, so it isn't billed again at renewal.
  if (addonRef) await admin.from("organizations").update({ overage_billed_inr: (o.overage_billed_inr || 0) + extra }).eq("id", o.id);
  await emailBill(admin, o, row, bill.id);
  return true;
}

async function emailBill(admin: Admin, o: BillingOrg, b: { plan_inr: number; plan_gst_inr: number; extra_inr: number; extra_gst_inr: number; total_inr: number; status: string; usage: Record<string, unknown> }, billId: string) {
  if (!emailConfigured()) return;
  const { data: owners } = await admin.from("org_members").select("user_id").eq("org_id", o.id).eq("role", "owner");
  const ids = (owners || []).map((x) => x.user_id);
  if (!ids.length) return;
  const { data: profiles } = await admin.from("profiles").select("email").in("id", ids);
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
  const plan = ORG_PLANS[o.plan as OrgPlan];
  const u = b.usage as { interviews: number; included_interviews: number; screens: number; included_screens: number };
  const lines = [
    `${plan.label} plan, next month: ${inr(b.plan_inr)}${b.plan_gst_inr ? ` + GST ${inr(b.plan_gst_inr)}` : ""}`,
    `Usage so far this month: ${u.interviews} of ${u.included_interviews} interviews, ${u.screens} of ${u.included_screens} CV screens`,
    b.extra_inr ? `Extra usage up to today: ${inr(b.extra_inr)}${b.extra_gst_inr ? ` + GST ${inr(b.extra_gst_inr)}` : ""}` : "No extra usage so far.",
    b.status === "scheduled"
      ? `Autopay will charge ${inr(b.total_inr)} on ${fmtDate(o.period_end)}.`
      : `Autopay will charge ${inr(b.total_inr)} for the plan on ${fmtDate(o.period_end)}. Your autopay method can't add the extra usage, so please pay ${inr(b.extra_inr + b.extra_gst_inr)} from Plan & usage before then.`,
    "Usage after today appears on next month's bill. If the total is above ₹15,000, your bank may ask you to approve the payment.",
  ];
  const text = `Your Proveo bill for ${o.name}\n\n${lines.join("\n")}\n\nSee it any time: ${site}/employers/billing`;
  const html = `<p>Your Proveo bill for <b>${o.name.replace(/</g, "&lt;")}</b></p><ul>${lines.map((l) => `<li>${l}</li>`).join("")}</ul><p><a href="${site}/employers/billing">Open Plan &amp; usage</a></p>`;
  let sent = false;
  for (const p of profiles || []) {
    if (!p.email) continue;
    const r = await sendEmail({ to: p.email, subject: `Your Proveo bill: ${inr(b.total_inr)} on ${fmtDate(o.period_end)}`, text, html, kind: "bill" });
    if (r === "sent") sent = true;
  }
  if (sent) await admin.from("org_bills").update({ emailed_at: new Date().toISOString() }).eq("id", billId);
}
