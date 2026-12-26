import Link from "next/link";
import { admit } from "@/lib/admin";
import { ago, fullDay } from "@/lib/admin/ist";
import { overview } from "@/lib/websites";
import type { SiteRow } from "@/lib/websites-types";
import { None, Page, Sheet } from "@/components/admin/ui";
import { Away, Due, Runs, State } from "@/components/admin/web-bits";

const List = ({ of, when }: { of: SiteRow[]; when: (s: SiteRow) => string }) => (
  <table className="tbl stackable"><thead><tr><th>Business</th><th>What they run</th><th>State</th><th>Since</th></tr></thead><tbody>{of.map((s) => <tr key={s.id}><td><Link href={`/admin/websites/${s.id}`}>{s.name}</Link><small>{s.address}</small></td><td data-l="What they run"><Runs s={s} /></td><td data-l="State"><State s={s} /></td><td data-l="Since">{when(s)}</td></tr>)}</tbody></table>
);
export default async function Approvals() {
  await admit();
  const o = await overview();
  if ("error" in o) return <Away title="Approvals" why={o.error} />;
  const wait = o.sites.filter((s) => s.waiting).sort((a, b) => (a.dueAt ?? 0) - a.now - ((b.dueAt ?? 0) - b.now)), back = o.sites.filter((s) => s.state === "changes"), ready = o.sites.filter((s) => s.state === "ready"), late = wait.filter((s) => s.dueAt && s.dueAt < s.now).length, n = o.settings.approvalDays;
  return (
    <Page title={wait.length ? `${wait.length} site${wait.length > 1 ? "s" : ""} to check` : "Nothing to check"} sub={`You promise an answer within ${n} working days. The clock on each line counts Monday to Friday, without public holidays and your own days off.`}>
      {late > 0 && <div className="say" data-tone="bad"><b>{late === 1 ? "One is late." : `${late} are late.`}</b> A line to the owner today helps, even before you decide.</div>}
      <Sheet flat title="Waiting for you">{wait.length ? <ul className="queue">{wait.map((s) => (
        <li key={s.id}><Link href={`/admin/websites/${s.id}`}><span className="swatch" style={{ "--c1": s.design.a, "--c2": s.design.b } as React.CSSProperties} aria-hidden="true" /><span className="w"><b>{s.name}</b><span><Runs s={s} />, {s.owner.area}</span><small>{s.update ? "Changes to a site that is open" : "A new site"}, sent {ago(s.submittedAt ?? s.createdAt, s.now)}</small></span><Due s={s} /><span className="btn main slim">Check</span></Link></li>))}</ul>
        : <None title="Every site has its answer">New ones appear here the moment an owner sends them, and an email goes to support.</None>}</Sheet>
      <Sheet flat title="Approved, not turned on yet" sub="Their free days start when they press the button, not before. They get a reminder after 3 days and after 10.">{ready.length ? <List of={ready} when={(s) => (s.approvedAt ? ago(s.approvedAt, s.now) : "")} /> : <None title="Nobody is waiting to turn on" />}</Sheet>
      <Sheet flat title="Back with the owner" sub="You asked for a change, and they haven't sent it again.">{back.length ? <List of={back} when={(s) => (s.submittedAt ? fullDay(s.submittedAt) : "")} /> : <None title="No open requests" />}</Sheet>
    </Page>
  );
}
