import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { clock, date, mine } from "@/lib/clinics";
import { BRAND, TEST } from "@/lib/config";
import { mode } from "@/lib/pay";
import { Approve } from "./approve";
export const metadata: Metadata = { title: "Practice payment", robots: { index: false } };
/** Stands in for Razorpay's window on test copies that have no Razorpay test keys. */
export default async function Practice({ params }: { params: Promise<{ id: string }> }) {
  if (!TEST || mode() !== "practice") notFound();
  const { id } = await params, m = await mine(id);
  if (!m) redirect("/login");
  const b = m.c.bill.next ?? m.c.bill;
  if (!m.c.bill.next && m.c.bill.status !== "created") redirect(`/c/${id}/plan`);
  const p = `₹${b.priceInr.toLocaleString("en-IN")}`;
  return (<main className="practice"><div><p className="ribbon">Practice payment, no real money</p><h1>Allow Autopay?</h1>
    <p>On the real site, Razorpay’s own window opens here, and you approve in your UPI app or with a card.</p>
    <dl><div><dt>Paid to</dt><dd>{BRAND}</dd></div><div><dt>For</dt><dd>{m.c.draft.name.en || m.c.apply.clinic}</dd></div><div><dt>Amount</dt><dd>{p} every month</dd></div><div><dt>First payment</dt><dd>{date(b.startAt ?? clock(m.c))}</dd></div></dl>
    <Approve id={id} /></div></main>);
}
