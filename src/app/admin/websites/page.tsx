import Link from "next/link";
import { admit } from "@/lib/admin";
import { ago, clock, DAY, fullDay, inr, within } from "@/lib/admin/ist";
import { websiteWeeks } from "@/lib/admin/numbers";
import { pulse } from "@/lib/admin/pulse";
import { HAND_SITES } from "@/lib/hand-sites";
import { overview } from "@/lib/websites";
import type { SiteState } from "@/lib/websites-types";
import { Meter, Ledger, Needs, None, Page, Say, Sheet } from "@/components/admin/ui";
import { Street } from "@/components/admin/web-bits";

const FIRST: Record<SiteState, number> = { review: 0, grace: 1, ready: 2, trial: 3, paid: 4, ending: 4, changes: 5, building: 6, held: 7, paused: 8, declined: 9 };
export default async function Websites() {
  const ctx = await admit(), [p, o] = await Promise.all([pulse(ctx), overview()]), now = Date.now();
  const needs = p.alerts.filter((a) => a.side !== "interviews"), other = p.alerts.filter((a) => a.side === "interviews").length;
  const top = { title: needs.length ? `${needs.length} thing${needs.length > 1 ? "s" : ""} need${needs.length > 1 ? "" : "s"} you` : "All clear today", hand: `${fullDay(now)}, ${clock(now)}`, sub: other ? <Link href="/admin" className="link">{other} more on the Interviews tab</Link> : undefined };
  const list = needs.map((a) => ({ n: a.n, title: a.title, text: a.text, href: a.href, go: a.go, tone: a.tone }));
  // Studio's enquiries are kept here, not in the builder, so they show even while the builder can't be reached.
  if ("error" in o) return <Page {...top}><Needs of={list} clear="No Studio enquiry is waiting for you." /><Say tone="wait">{o.error}</Say></Page>;
  const street = o.sites.filter((s) => s.state !== "declined").sort((a, b) => (a.waiting ? 0 : FIRST[a.state]) - (b.waiting ? 0 : FIRST[b.state]) || b.createdAt - a.createdAt);
  const ending = o.sites.filter((s) => s.state === "trial" && s.trialEndsAt).sort((a, b) => a.trialEndsAt! - a.now - (b.trialEndsAt! - b.now)).slice(0, 6), days = o.settings.trialDays;
  const happened = [
    ...o.sites.flatMap((s) => [
      { at: s.createdAt, id: s.id, title: `${s.name} applied`, text: s.other ? `“${s.other}”` : s.kind }, { at: s.submittedAt, id: s.id, title: `${s.name} sent ${s.update ? "changes" : "its site"} for approval`, text: "" }, { at: s.openedAt, id: s.id, title: `${s.name} turned its site on`, text: `${days} free days started` },
      ...s.charges.slice(0, 2).map((c) => ({ at: c.at, id: s.id, title: `${s.name} paid ${inr(c.inr)}`, text: "Autopay" })),
    ]),
    ...o.interest.slice(0, 8).map((x) => ({ at: x.at, id: "", title: `${x.business || x.name} would like a website`, text: x.other ? `“${x.other}”` : x.group })),
  ].flatMap((x) => (x.at ? [{ ...x, at: x.at }] : [])).sort((a, b) => b.at - a.at).slice(0, 9);
  return (
    <Page {...top}>
      <Needs of={list} clear="No site waits for you, every payment went through, and nobody has asked anything." />
      {street.length + HAND_SITES.length ? <Sheet bare title="The street" action={<Link href="/admin/websites/sites" className="link">All {o.sites.length + HAND_SITES.length} sites</Link>}><Street sites={street.slice(0, 24)} hand={HAND_SITES} /></Sheet> : <Sheet title="The street"><None title="No shops yet">The first business that applies opens its shutter here.</None></Sheet>}
      <Sheet flat title="This week" action={<Link href="/admin/websites/weekly" className="link">All weeks, Excel and picture</Link>}><Ledger rows={websiteWeeks(o).metrics.filter((m) => m.key !== "ai")} /></Sheet>
      <div className="cols">
        <Sheet title="Free days ending next" sub="Sites pause by themselves after the last free day, unless Autopay is on.">{ending.length ? <ul className="trials">{ending.map((s) => { const left = s.trialEndsAt! - s.now, soon = left < 3 * DAY && s.autopay !== "on"; return <li key={s.id}><Link href={`/admin/websites/${s.id}`}>{s.name}</Link><span className={soon ? "warnt" : "quiet"}>{s.autopay === "on" ? "Autopay is on" : `ends ${within(s.trialEndsAt!, s.now)}`}</span><Meter part={1 - left / Math.max(days * DAY, s.trialEndsAt! - (s.openedAt ?? s.now))} tone={soon ? "bad" : undefined} label={`${s.name}: ${Math.ceil(left / DAY)} free days left`} /></li>; })}</ul> : <None title="Nobody is in their free days" />}</Sheet>
        <Sheet title="Just now">{happened.length ? <ul className="line">{happened.map((h, i) => <li key={i}><Link href={h.id ? `/admin/websites/${h.id}` : "/admin/websites/interest"} style={{ fontWeight: 620, textDecoration: "none" }}>{h.title}</Link><small>{[h.text, ago(h.at, now)].filter(Boolean).join(", ")}</small></li>)}</ul> : <None title="Nothing has happened yet" />}</Sheet>
      </div>
    </Page>
  );
}
