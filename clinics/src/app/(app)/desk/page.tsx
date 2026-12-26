import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { session, waitingFor } from "@/lib/session";
import { clock, date, everyone, settings } from "@/lib/clinics";
import { access, autopayOn } from "@/lib/billing";
import { addressOf, TEST } from "@/lib/config";
import { DAILY, today } from "@/lib/spend";
import { TRADE } from "@/lib/trades";
import { stateOf } from "@/lib/view";
import { dayName, standing } from "@/lib/workdays";
import { mode, testPayments } from "@/lib/pay";
import { Head } from "../chrome";
import { DeskSettings } from "./settings";
export const metadata: Metadata = { title: "Approvals", robots: { index: false } };
export default async function Desk() {
  const who = await session();
  if (!who) redirect("/login");
  if (!who.admin) { if ((await waitingFor()).step === "setup") redirect("/my/security"); notFound(); }
  const [all, s, ai] = await Promise.all([everyone(), settings(), today()]);
  const wait = all.filter((c) => c.status === "review").sort((a, b) => (a.dueBy ?? 0) - (b.dueBy ?? 0)), rest = all.filter((c) => c.status !== "review");
  const paying = all.filter((c) => autopayOn(c.bill)), open = all.filter((c) => access(c, clock(c)).open).length;
  return (<><Head who={who} /><main className="narrow wide desk">
    <h1>{wait.length ? `${wait.length} ${wait.length === 1 ? "site is" : "sites are"} waiting for you` : "Nothing is waiting"}</h1>
    {wait.length > 0 && <ul className="queue">{wait.map((c) => <li key={c.id}><Link href={`/desk/${c.id}`}><b>{c.apply.clinic}</b><span>{TRADE[c.trade].label}, {c.apply.area}</span><span>{c.live ? "Changes to a live site" : "New site"}, sent {date(c.submittedAt!)}{c.dueBy ? <>, <b className={`due ${standing(c.dueBy, clock(c))}`}>{standing(c.dueBy, clock(c)) === "late" ? "late, was due" : standing(c.dueBy, clock(c)) === "today" ? "due today," : "answer by"} {dayName(c.dueBy)}</b></> : null}</span><strong>Check</strong></Link></li>)}</ul>}
    <dl className="nums"><div><dt>Sites open</dt><dd>{open}</dd></div><div><dt>Autopay on</dt><dd>{paying.length}</dd></div><div><dt>Coming in each month</dt><dd>₹{paying.reduce((n, c) => n + c.bill.priceInr, 0).toLocaleString("en-IN")}</dd></div><div><dt>AI used today</dt><dd>${(ai.micro / 1e6).toFixed(2)} <small>of ${(DAILY / 1e6).toFixed(0)} at most</small></dd></div></dl>
    <h2>All sites</h2>
    {rest.length ? <div className="tablewrap"><table className="all"><thead><tr><th>Business</th><th>State</th><th>Autopay</th><th>Free days end</th></tr></thead><tbody>{rest.map((c) => { const st = stateOf(c, clock(c)); return <tr key={c.id}><td><Link href={`/desk/${c.id}`}>{c.apply.clinic}</Link><small>{addressOf(c.slug)}</small></td><td><span className={`state ${st.tone}`}>{st.label}</span></td><td data-l="Autopay:">{autopayOn(c.bill) ? `₹${c.bill.priceInr} a month` : "Off"}</td><td data-l={c.trialEndsAt ? "Free days end" : "Free days:"}>{c.trialEndsAt ? date(c.trialEndsAt) : "Not started"}</td></tr>; })}</tbody></table></div> : <p>No others yet.</p>}
    <DeskSettings price={s.priceInr} set={s.priceSet} accepting={s.accepting} test={TEST} pay={mode() === "off" ? "Payments are off: no Razorpay keys are set." : mode() === "practice" ? "Payments go to the practice bank. No Razorpay keys are set." : testPayments() ? "Razorpay test keys are in use. No real money moves." : "Real payments are on."} />
  </main></>);
}
