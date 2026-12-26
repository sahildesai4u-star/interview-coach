import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { access, autopayOn } from "@/lib/billing";
import { clock, date, mine, settings } from "@/lib/clinics";
import { enquiries } from "@/lib/requests";
import { addressOf, TEST, TRIAL_DAYS } from "@/lib/config";
import { mode, testPayments } from "@/lib/pay";
import { stateOf } from "@/lib/view";
import { subjectOf } from "@/lib/letters";
import { Front } from "@/components/front";
import { Mini } from "@/components/mini";
import { Shell } from "../shell";
import { Autopay, Erase } from "./actions";
import { TestTools } from "../../../test-tools";
export const metadata: Metadata = { title: "Plan" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, m = await mine(id);
  if (!m) redirect("/login");
  const { c, who } = m, open = c.live ? (await enquiries(c)).filter((x) => !x.done).length : 0, now = clock(c), a = access(c, now), b = c.bill, s = await settings(), on = autopayOn(b), left = c.trialEndsAt ? Math.max(0, Math.ceil((c.trialEndsAt - now) / 86_400_000)) : 0;
  const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`, price = rupees(on ? b.priceInr : s.priceInr);
  const next = b.paidUntil && b.paidUntil > now ? b.paidUntil : b.startAt ?? c.trialEndsAt;
  const [title, text] = a.why === "hidden" ? ["Your free days haven’t started", `They start when your site is approved and opens, and last ${TRIAL_DAYS} days. There is nothing to pay or set up before that.`]
    : a.why === "held" ? ["Your site is switched off by Proveo", c.reviewNote || "Please write to us."]
    : a.why === "trial" ? on ? ["Autopay is on", `Your free days run until ${date(c.trialEndsAt!)}. The first payment of ${price} is taken then.`] : [left === 1 ? "Your last free day" : `${left} free days left`, `They end on ${date(c.trialEndsAt!)}. Turn on Autopay before then and nothing changes for your patients.`]
    : a.why === "paid" ? ["Paid and open", `The next payment of ${price} is due on ${date(b.paidUntil!)}.`]
    : a.why === "waiting" ? ["Waiting for the bank", "The payment is due now. Your site stays open while the bank answers."]
    : a.why === "grace" ? ["The last payment didn’t go through", `Your site stays open until ${date(a.until!)}. ${b.status === "halted" ? "The bank has stopped trying, so please set up Autopay again." : "The bank is trying again. If your balance was low, topping it up is enough."}`]
    : a.why === "ending" ? ["Autopay is off", `Your site stays open until ${date(a.until!)}, then it pauses. Turn Autopay back on to keep it open.`]
    : ["Your site is paused", "Patients see only your name, address and phone number. Everything you made is kept, and the site opens again as soon as Autopay is on."];
  const canStart = Boolean(c.approvedAt) && !c.held && (!on || b.status === "pending");
  return <Shell c={c} who={who} at="plan" open={open}><main className="narrow split plan">
    <div>
      <h1>{title}</h1><p className="lead">{text}</p>
      {canStart && <div className="price"><b>{rupees(s.priceInr)}</b><span>a month, by UPI Autopay or card{TEST && !s.priceSet ? ". Test price, not decided yet" : ""}</span></div>}
      {(canStart || (on && b.status !== "pending") || b.status === "pending") && <Autopay id={id} on={on} start={canStart} price={rupees(s.priceInr)} first={a.why === "trial" ? date(c.trialEndsAt!) : b.paidUntil && b.paidUntil > now ? date(b.paidUntil) : "today"} until={date(Math.max(b.paidUntil ?? 0, c.trialEndsAt ?? 0, 0) || now)} name={c.draft.name.en || c.apply.clinic} email={c.email} phone={c.apply.phone} test={testPayments()} off={mode() === "off"} />}
      {on && next && <p className="small">Your bank or UPI app also lists this under Autopay, and you can stop it there too.</p>}
      <h2>Payments</h2>
      {b.charges.length ? <table className="pays"><thead><tr><th>Date</th><th>Amount</th><th>Reference</th></tr></thead><tbody>{b.charges.map((x) => <tr key={x.id}><td>{date(x.at)}</td><td>{rupees(x.inr)}</td><td>{x.id}</td></tr>)}</tbody></table> : <p>None so far.</p>}
      <h2>What has happened</h2>
      <ul className="log">{c.log.slice(0, 12).map((x, i) => <li key={i}><span>{date(x.at)}</span>{x.what}</li>)}</ul>
      {c.email === who.email && <Erase id={id} slug={c.slug} />}
    </div>
    <div><Front name={c.draft.name.en || c.apply.clinic} up={stateOf(c, now).up} plate={addressOf(c.slug)}><Mini world={c.draft.world} tone={c.draft.tone} line={c.draft.tagline.en || c.apply.kind} /></Front>
      {TEST && <TestTools id={id} now={date(now)} days={Math.round((c.shift || 0) / 86_400_000)} bank={b.status} practice={b.provider === "practice"} outbox={c.outbox.map((x) => ({ at: x.at, to: x.to, went: x.went, subject: subjectOf(x.letter) }))} live={Boolean(c.live)} />}</div>
  </main></Shell>;
}
