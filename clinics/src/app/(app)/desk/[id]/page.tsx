import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { session } from "@/lib/session";
import { clock, date, load, stamp } from "@/lib/clinics";
import { addressOf, TEST } from "@/lib/config";
import { access } from "@/lib/billing";
import { changes } from "@/lib/diff";
import { findings, showPhone } from "@/lib/rules";
import { TRADE } from "@/lib/trades";
import { dateText } from "@/lib/say";
import { stateOf } from "@/lib/view";
import { dayName } from "@/lib/workdays";
import { Head } from "../../chrome";
import { siteUrl } from "../../c/[id]/shell";
import { account } from "@/lib/account";
import { Talk } from "../../c/[id]/messages/talk";
import { Decide, SecondOff } from "./decide";
export const metadata: Metadata = { title: "Check a site", robots: { index: false } };
export default async function One({ params }: { params: Promise<{ id: string }> }) {
  const who = await session();
  if (!who) redirect("/login");
  const c = who.admin ? await load((await params).id) : null;
  if (!c) notFound();
  const locked = Boolean((await account(c.email))?.second?.on);
  const d = c.draft, st = stateOf(c, clock(c)), diff = c.live ? changes(c.live, d) : null, must = findings(d).filter((f) => f.must);
  return (<><Head who={who} /><main className="check">
    <div>
      <p><Link href="/desk">All approvals</Link></p>
      <h1>{c.apply.clinic}</h1><p><span className={`state ${st.tone}`}>{st.label}</span></p>
      <dl className="facts">
        <div><dt>Address</dt><dd>{addressOf(c.slug)}{access(c, clock(c)).open && <> <a href={siteUrl(c.slug)} target="_blank" rel="noopener">Open</a></>}</dd></div>
        <div><dt>Applied by</dt><dd>{c.apply.role}, {c.email}, on {date(c.createdAt)}</dd></div>
        <div><dt>Phone</dt><dd><a href={`tel:${c.apply.phone}`}>{showPhone(c.apply.phone)}</a>{d.phone && d.phone !== c.apply.phone && <b> The site shows a different number: {showPhone(d.phone)}</b>}</dd></div>
        <div><dt>Area</dt><dd>{c.apply.area}</dd></div>
        <div><dt>Kind</dt><dd>{TRADE[c.trade].label}: {c.apply.kind}</dd></div>
        {c.status === "review" && c.dueBy && <div><dt>Answer by</dt><dd><b>{dayName(c.dueBy)}</b></dd></div>}
        {c.trade === "food" && <div><dt>FSSAI</dt><dd>{d.fssai || "Not given"}</dd></div>}
        {d.doctors.map((x) => <div key={x.id}><dt>{c.trade === "clinic" ? "Doctor" : TRADE[c.trade].staff}</dt><dd><b>{x.name.en}</b>{(c.trade === "clinic" || x.quals) && <><br />{x.quals || "No degrees given"}</>}{c.trade === "clinic" && <><br />Registration {x.reg || "not given"}{x.council && `, ${x.council}`}</>}</dd></div>)}
        {d.offers.length > 0 && <div><dt>Offers</dt><dd>{d.offers.map((o) => <span key={o.id}>{o.text.en}, until {o.till ? dateText(o.till, "en") : "no date"}<br /></span>)}</dd></div>}
        {d.praise.length > 0 && <div><dt>Customers’ words</dt><dd>{d.praise.map((o) => <span key={o.id}>“{o.text}” {o.by}{o.ok ? "" : " (not confirmed, not shown)"}<br /></span>)}</dd></div>}
      </dl>
      {diff && c.status === "review" && <><h2>What changed</h2>{diff.length ? <ul className="diff">{diff.map((x, i) => <li key={i}><b>{x.what}</b>{x.was && <del>{x.was}</del>}{x.now ? <ins>{x.now}</ins> : <i>Removed</i>}</li>)}</ul> : <p>Nothing differs from the live site.</p>}</>}
      {must.length > 0 && c.status === "review" && <><h2>Still to fix by the owner</h2><ul className="finds">{must.map((f) => <li key={f.text}>{f.text}</li>)}</ul></>}
      <Decide id={c.id} seen={stamp(d)} status={c.status} held={c.held} approved={Boolean(c.approvedAt)} ready={!must.length} name={c.apply.clinic} checks={TRADE[c.trade].check} />
      <h2>Messages with the owner</h2><Talk id={c.id} first={c.talk} me="proveo" />
      {locked && <SecondOff id={c.id} />}
      <h2>What has happened</h2><ul className="log">{c.log.slice(0, 15).map((x, i) => <li key={i}><span>{date(x.at)}</span>{x.what}</li>)}</ul>
      {TEST && <p><Link href={`/c/${c.id}/plan`}>Test tools and plan of this site</Link></p>}
    </div>
    <div className="device wide"><iframe src={`/draft/${c.id}`} title={`Site of ${c.apply.clinic}`} /></div>
  </main></>);
}
