import Link from "next/link";
import { admit } from "@/lib/admin";
import { ago, inr, shortDay } from "@/lib/admin/ist";
import { HAND_SITES, handFound, isHand } from "@/lib/hand-sites";
import { overview } from "@/lib/websites";
import type { SiteRow } from "@/lib/websites-types";
import { Down, Filter, None, Page, Pages, Pill, Search, Sheet } from "@/components/admin/ui";
import { Away, DomainPill, HandLink, Runs, shortOf, State } from "@/components/admin/web-bits";

const SIZE = 30, SHOW: [string, string, (s: SiteRow) => boolean][] = [["", "All", () => true], ["open", "Open", (s) => s.open], ["sample", "Samples", () => false], ["waiting", "To check", (s) => s.waiting], ["ready", "Not turned on", (s) => s.state === "ready"], ["building", "Being built", (s) => s.state === "building" || s.state === "changes"], ["paying", "Paying", (s) => s.autopay === "on"], ["domain", "Own domain", (s) => Boolean(s.domain)], ["off", "Paused or off", (s) => ["paused", "held"].includes(s.state)], ["declined", "Declined", (s) => s.state === "declined"]];
export default async function Sites({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; run?: string; page?: string }> }) {
  await admit();
  const [s, o] = await Promise.all([searchParams, overview()]);
  if ("error" in o) return <Away title="Sites" why={o.error} />;
  const q = (s.q || "").trim().slice(0, 80), low = q.toLowerCase(), show = SHOW.find((x) => x[0] === s.show) ?? SHOW[0], run = o.trades.some((t) => t.id === s.run) ? s.run! : "", page = Math.max(1, Number(s.page) || 1);
  const found = o.sites.filter((x) => !low || [x.name, x.address, x.domain?.name ?? "", x.owner.name, x.owner.email, x.owner.phone, x.owner.area, x.kind].join(" ").toLowerCase().includes(low)), kind = found.filter((x) => !run || x.trade === run), made = handFound(low), shown = (v: string, t: string) => made.filter((x) => (!t || x.trade === t) && (!v || v === x.state)), list = [...shown(show[0], run), ...kind.filter(show[2])], part = list.slice((page - 1) * SIZE, page * SIZE), used = o.trades.filter((t) => t.id === run || found.some((x) => x.trade === t.id) || made.some((x) => x.trade === t.id));
  return (
    <Page title="Sites" sub="Every business that has applied, in any state, and the pages Proveo made by hand." actions={<Down what="sites">Excel</Down>}>
      <div>
        <div className="bar"><Search q={q} place="Name, address, owner or area" keep={{ show: show[0], run }} /></div>
        <div className="bar"><Filter base="/admin/websites/sites" name="show" now={show[0]} keep={{ q, run }} of={SHOW.map(([v, l, f]) => [v, l, kind.filter(f).length + shown(v, run).length] as [string, string, number]).filter(([v, , n]) => n || v === show[0] || !v)} /></div>
        {used.length > 1 && <div className="bar"><Filter base="/admin/websites/sites" name="run" now={run} keep={{ q, show: show[0] }} of={[["", "Every kind"], ...used.map((t) => [t.id, shortOf(t), found.filter((x) => x.trade === t.id && show[2](x)).length + shown(show[0], t.id).length] as [string, string, number])]} /></div>}
        <Sheet flat>
          {part.length ? <table className="tbl stackable"><thead><tr><th>Business</th><th>What they run</th><th>State</th><th>Autopay</th><th>Next date</th><th>Applied</th></tr></thead><tbody>{part.map((x) => isHand(x) ? (
            <tr key={x.id}><td><HandLink s={x}>{x.name}</HandLink><small>{x.address}</small></td><td data-l="What they run">{x.kind}</td><td data-l="State"><Pill tone={x.state === "open" ? "good" : "calm"}>{x.label}</Pill><small>{x.note}</small></td><td data-l="Autopay" className="day"><span className="quiet">None</span></td><td data-l="Next date" className="day"><span className="quiet">None</span></td><td data-l="Applied" className="day">Made by hand<small>{ago(x.since, o.now)}</small></td></tr>) : (
            <tr key={x.id}><td><Link href={`/admin/websites/${x.id}`}>{x.name}</Link><small>{x.address}</small>{x.domain && <small>{x.domain.name}{(x.domain.state === "ours" || x.domain.state === "down" || show[0] === "domain") && <> <DomainPill d={x.domain} /></>}</small>}</td><td data-l="What they run"><Runs s={x} /></td><td data-l="State"><span className="two-pills"><State s={x} />{x.update && <Pill tone="wait">Changes to check</Pill>}{x.asked && <Pill tone="wait">Asked you</Pill>}</span></td><td data-l="Autopay" className="day">{x.autopay === "on" ? `${inr(x.priceInr)} a month` : x.autopay === "failed" ? <Pill tone="bad">Failed</Pill> : x.autopay === "stopping" ? "Stopping" : <span className="quiet">Off</span>}</td><td data-l="Next date" className="day">{x.state === "trial" ? <>{shortDay(x.trialEndsAt!)}<small>free days end</small></> : x.paidUntil && x.open ? <>{shortDay(x.paidUntil)}<small>paid until</small></> : <span className="quiet">None</span>}</td><td data-l="Applied" className="day">{ago(x.createdAt, o.now)}</td></tr>))}</tbody></table>
            : <None title={q ? `Nothing matches “${q}”` : "No sites here"}>{q ? "Try a part of the name, or the owner's email." : o.sites.length + HAND_SITES.length ? "Choose another filter above." : "The first business that applies shows up here."}</None>}
          <Pages base="/admin/websites/sites" page={page} size={SIZE} total={list.length} keep={{ q, show: show[0], run }} />
        </Sheet>
      </div>
    </Page>
  );
}
