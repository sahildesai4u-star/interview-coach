import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { access, autopayOn, readyToTurnOn } from "@/lib/billing";
import { clock, date, mine, settings } from "@/lib/clinics";
import { enquiries } from "@/lib/requests";
import { addressOf, TEST, TRIAL_DAYS } from "@/lib/config";
import { ownOf } from "@/lib/home";
import { modeFor, testPayments } from "@/lib/pay";
import { stateOf } from "@/lib/view";
import { subjectOf } from "@/lib/letters";
import { Front } from "@/components/front";
import { SiteMini } from "@/components/mini";
import { Shell, siteUrl } from "../shell";
import { TurnOn } from "../turn-on";
import { Autopay, Erase } from "./actions";
import { TestTools } from "../../../test-tools";
export const metadata: Metadata = { title: "Plan" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, m = await mine(id);
  if (!m) redirect("/login");
  const { c, who } = m, open = c.live ? (await enquiries(c)).filter((x) => !x.done).length : 0, now = clock(c), a = access(c, now), b = c.bill, s = await settings(), on = autopayOn(b), ready = readyToTurnOn(c), left = c.trialEndsAt ? Math.max(0, Math.ceil((c.trialEndsAt - now) / 86_400_000)) : 0;
  const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`, price = rupees(on ? b.priceInr : s.priceInr);
  const next = b.paidUntil && b.paidUntil > now ? b.paidUntil : b.startAt ?? c.trialEndsAt;
  const [title, text] = a.why === "hidden" ? ready ? ["Approved. Turn it on when you’re ready", `Your ${TRIAL_DAYS} free days start when you press the button, and not before.`] : ["Your free days haven’t started", `They start on the day you turn your site on, after our check, and last ${TRIAL_DAYS} days. There is nothing to pay before that.`]
    : a.why === "held" ? ["Your site is switched off by Proveo", c.reviewNote || "Please write to us."]
    : a.why === "trial" ? b.status === "pending" || b.status === "halted" ? ["The last payment didn’t go through", `Your site stays open, because your free days run until ${date(c.trialEndsAt!)}. ${b.status === "halted" ? "The bank has stopped trying, so please set up Autopay again." : "The bank is trying again, and there is nothing you need to do today."}`] : on ? ["Autopay is on", `Your free days run until ${date(c.trialEndsAt!)}. The ${b.charges.length ? "next" : "first"} payment of ${price} is taken ${(b.startAt ?? 0) > c.trialEndsAt! + 86_400_000 ? `on ${date(b.startAt!)}` : "then"}.`] : [left === 1 ? "Your last free day" : `${left} free days left`, modeFor(id) === "off" ? "Payments aren’t open yet, so there is nothing to pay. Your site stays open and free until they are, and we write to you first." : `They end on ${date(c.trialEndsAt!)}. Turn on Autopay before then and nothing changes for the people who visit.`]
    : a.why === "paid" ? ["Paid and open", `The next payment of ${price} is due on ${date(b.paidUntil!)}.`]
    : a.why === "waiting" ? ["Waiting for the bank", "The payment is due now. Your site stays open while the bank answers."]
    : a.why === "grace" ? ["The last payment didn’t go through", `Your site stays open until ${date(a.until!)}. ${b.status === "halted" ? "The bank has stopped trying, so please set up Autopay again." : "The bank is trying again. If your balance was low, topping it up is enough."}`]
    : a.why === "ending" ? ["Autopay is off", `Your site stays open until ${date(a.until!)}, then it pauses. Turn Autopay back on to keep it open.`]
    : ["Your site is paused", "People see only your name, address and phone number. Everything you made is kept, and the site opens again as soon as Autopay is on."];
  const canStart = Boolean(c.trialEndsAt) && !c.held && (!on || b.status === "pending");
  return <Shell c={c} who={who} at="plan" open={open}><main className="narrow split plan">
    <div>
      <h1>{title}</h1>{!ready && <p className="lead">{text}</p>}
      {ready && <TurnOn id={id} owner={c.email === who.email} days={TRIAL_DAYS} address={addressOf(c.slug)} url={siteUrl(c)} />}
      {canStart && <div className="price"><b>{rupees(s.priceInr)}</b><span>a month, by UPI Autopay or card{TEST && !s.priceSet ? ". Test price, not decided yet" : ""}</span></div>}
      {(canStart || (on && b.status !== "pending") || b.status === "pending") && <Autopay id={id} on={on} start={canStart} price={rupees(s.priceInr)} first={a.why === "trial" ? date(Math.max(c.trialEndsAt!, b.paidUntil ?? 0)) : b.paidUntil && b.paidUntil > now ? date(b.paidUntil) : "today"} until={date(Math.max(b.paidUntil ?? 0, c.trialEndsAt ?? 0, 0) || now)} name={c.draft.name.en || c.apply.clinic} email={c.email} phone={c.apply.phone} test={testPayments()} off={modeFor(id) === "off"} />}
      {on && next && <p className="small">Your bank or UPI app also lists this under Autopay, and you can stop it there too.</p>}
      <h2>Payments</h2>
      {b.charges.length ? <table className="pays"><thead><tr><th>Date</th><th>Amount</th><th>Reference</th></tr></thead><tbody>{b.charges.map((x) => <tr key={x.id}><td>{date(x.at)}</td><td>{rupees(x.inr)}</td><td>{x.id}</td></tr>)}</tbody></table> : <p>None so far.</p>}
      <h2>What has happened</h2>
      <ul className="log">{c.log.slice(0, 12).map((x, i) => <li key={i}><span>{date(x.at)}</span>{x.what}</li>)}</ul>
      {c.email === who.email && <Erase id={id} slug={c.slug} />}
    </div>
    <div><Front name={c.draft.name.en || c.apply.clinic} up={stateOf(c, now).up} plate={ownOf(c)}><SiteMini site={c.draft} line={c.draft.tagline.en || c.apply.kind} id={c.id} /></Front>
      {TEST && <TestTools id={id} now={date(now)} days={Math.round((c.shift || 0) / 86_400_000)} bank={b.status} practice={b.provider === "practice"} outbox={c.outbox.map((x) => ({ at: x.at, to: x.to, went: x.went, subject: subjectOf(x.letter) }))} live={Boolean(c.live)} />}</div>
  </main></Shell>;
}
