import Link from "next/link";
import { admit } from "@/lib/admin";
import { DAY, dayTime, fullDay, inr, within } from "@/lib/admin/ist";
import { websiteWeeks } from "@/lib/admin/numbers";
import { overview } from "@/lib/websites";
import type { SiteRow } from "@/lib/websites-types";
import { Bars } from "@/components/admin/bars";
import { Down, Filter, None, Num, Page, Pill, Say, Sheet } from "@/components/admin/ui";
import { Away, State } from "@/components/admin/web-bits";

const SHOW: [string, string, (s: SiteRow) => boolean][] = [["", "All that are on", (s) => Boolean(s.openedAt)], ["trial", "Free days", (s) => s.state === "trial"], ["paying", "Autopay on", (s) => s.autopay === "on"], ["grace", "Payment failed", (s) => s.state === "grace"], ["ending", "Stopping", (s) => s.state === "ending"], ["paused", "Paused", (s) => s.state === "paused"]];
const PAY = { off: ["wait", "Autopay isn't connected. Sites can use their free days, but nobody can pay yet."], practice: [undefined, "This is a test copy. Payments go to a practice bank, and no money moves."], test: ["wait", "Razorpay test keys are in use. No real money moves."], live: null } as const;
export default async function Money({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await admit();
  const [s, o] = await Promise.all([searchParams, overview()]);
  if ("error" in o) return <Away title="Free days and Autopay" why={o.error} />;
  const show = SHOW.find((x) => x[0] === s.show) ?? SHOW[0], paying = o.sites.filter((x) => x.autopay === "on"), list = o.sites.filter(show[2]).sort((a, b) => (a.nextCharge ?? a.paidUntil ?? a.trialEndsAt ?? 0) - a.now - ((b.nextCharge ?? b.paidUntil ?? b.trialEndsAt ?? 0) - b.now)), charges = o.sites.flatMap((x) => x.charges.map((c) => ({ ...c, s: x }))).sort((a, b) => b.at - a.at), weeks = websiteWeeks(o, 12), income = weeks.metrics.find((m) => m.key === "income")!, note = PAY[o.health.pay];
  const done = o.sites.filter((x) => x.trialEndsAt && x.trialEndsAt < x.now), kept = done.filter((x) => x.charges.length);
  return (
    <Page title="Free days and Autopay" sub={`${o.settings.trialDays} free days from the moment an owner turns the site on. Then ${inr(o.settings.priceInr)} a month by Autopay, or the site pauses.`} actions={<Down what="web-payments">Excel</Down>}>
      {note && <Say tone={note[0]}>{note[1]}</Say>}
      <div className="week"><Num label="Coming in each month" value={inr(paying.reduce((n, x) => n + x.priceInr, 0))} more={`${paying.length} site${paying.length === 1 ? "" : "s"} on Autopay`} href="/admin/websites/money?show=paying" /><Num label="In their free days" value={o.sites.filter((x) => x.state === "trial").length} href="/admin/websites/money?show=trial" /><Num label="Stayed after the free days" value={done.length ? `${Math.round((kept.length / done.length) * 100)}%` : "None yet"} more={done.length ? `${kept.length} of ${done.length}` : undefined} /><Num label="Payment failed" value={o.sites.filter((x) => x.state === "grace").length} href="/admin/websites/money?show=grace" /></div>
      <div>
        <div className="bar"><Filter base="/admin/websites/money" name="show" now={show[0]} of={SHOW.map(([v, l, f]) => [v, l, o.sites.filter(f).length])} /></div>
        <Sheet flat>{list.length ? <table className="tbl stackable"><thead><tr><th>Business</th><th>State</th><th>Autopay</th><th>What happens next</th><th className="r">Paid so far</th></tr></thead><tbody>{list.map((x) => { const soon = x.state === "trial" && x.autopay !== "on" && x.trialEndsAt! - x.now < 3 * DAY; return (
          <tr key={x.id}><td><Link href={`/admin/websites/${x.id}`}>{x.name}</Link><small>{x.owner.name}</small></td><td data-l="State"><State s={x} /></td><td data-l="Autopay">{x.autopay === "on" ? <Pill tone="good">{inr(x.priceInr)} a month</Pill> : x.autopay === "failed" ? <Pill tone="bad">Failed</Pill> : x.autopay === "stopping" ? <Pill tone="wait">Stopping</Pill> : <span className="quiet">Off</span>}</td>
            <td data-l="Next"><span className={soon ? "warnt" : ""}>{x.state === "held" ? "Nothing, it is switched off" : x.nextCharge ? `Payment on ${fullDay(x.nextCharge)}` : x.state === "trial" ? `Pauses ${within(x.trialEndsAt!, x.now)}` : x.state === "ending" && x.paidUntil ? `Closes ${fullDay(x.paidUntil)}` : x.state === "grace" ? "The bank tries again" : "Opens when they pay"}</span></td><td className="r" data-l="Paid so far">{inr(x.charges.reduce((n, c) => n + c.inr, 0))}</td></tr>); })}</tbody></table> : <None title="No sites here">{o.sites.some((x) => x.openedAt) ? "Choose another filter above." : "The first site that is turned on shows up here."}</None>}</Sheet>
      </div>
      <div className="cols">
        <Sheet title="Money in, last 12 weeks" action={<span className="num quiet">{inr(income.values.reduce((a, b) => a + b, 0))}</span>}><Bars money what="each week" days={income.values.map((v, i) => ({ label: weeks.labels[i].split(" to ")[0], long: weeks.labels[i], value: v }))} /></Sheet>
        <Sheet title="Payments">{charges.length ? <ul className="line">{charges.slice(0, 10).map((c) => <li key={c.id}><Link href={`/admin/websites/${c.s.id}`} style={{ fontWeight: 620, textDecoration: "none" }}>{c.s.name}</Link>, {inr(c.inr)}<small>{dayTime(c.at)}</small></li>)}</ul> : <None title="No payments yet" />}<p className="quiet small" style={{ marginTop: 14 }}>To give a payment back, open it in Razorpay. Its number is on the site&apos;s page.</p></Sheet>
      </div>
    </Page>
  );
}
