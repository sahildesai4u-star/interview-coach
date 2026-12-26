import Link from "next/link";
import { admit } from "@/lib/admin";
import { ago, DAY } from "@/lib/admin/ist";
import { overview } from "@/lib/websites";
import { None, Num, Page, Pill, Say, Sheet } from "@/components/admin/ui";
import { Away, Reach, tel } from "@/components/admin/web-bits";

const MODE = { on: ["good", "WhatsApp is connected. Each request goes to the owner's phone, and their answer goes back to the visitor."], off: ["wait", "WhatsApp isn't connected yet. Requests still reach owners on their page and by email."], practice: [undefined, "This is a test copy. Messages stay on a practice phone inside each site's page, and nothing reaches WhatsApp."] } as const;
export default async function WhatsApp() {
  await admit();
  const o = await overview();
  if ("error" in o) return <Away title="WhatsApp" why={o.error} />;
  const on = o.sites.filter((s) => s.wa.state === "on"), wait = o.sites.filter((s) => s.wa.state === "waiting"), bad = o.sites.filter((s) => s.wa.failedAt), off = o.sites.filter((s) => s.open && s.wa.state === "off"), mode = MODE[o.health.whatsapp], list = [...bad, ...wait, ...on.filter((s) => !s.wa.failedAt)];
  return (
    <Page title="WhatsApp" sub="Where each business gets its requests. A number works only after someone holding that phone has said yes on it.">
      <Say tone={mode[0]}>{mode[1]}</Say>
      <div className="week"><Num label="Get requests on WhatsApp" value={on.length} /><Num label="Haven't said yes yet" value={wait.length} /><Num label="A message didn't arrive" value={bad.length} /><Num label="Open without WhatsApp" value={off.length} /></div>
      <Sheet flat title="Numbers">{list.length ? <table className="tbl stackable"><thead><tr><th>Business</th><th>Number</th><th>State</th><th>Reach the owner</th></tr></thead><tbody>{list.map((s) => <tr key={s.id}><td><Link href={`/admin/websites/${s.id}`}>{s.name}</Link><small>{s.owner.name}</small></td><td data-l="Number" className="num">{tel(s.wa.number)}</td><td data-l="State">{s.wa.failedAt ? <Pill tone="bad">Last message failed {ago(s.wa.failedAt, s.now)}</Pill> : s.wa.state === "on" ? <Pill tone="good">On</Pill> : <Pill tone={s.wa.askedAt && s.now - s.wa.askedAt > 2 * DAY ? "bad" : "wait"}>No answer since {s.wa.askedAt ? ago(s.wa.askedAt, s.now) : "we asked"}</Pill>}</td><td><span className="acts"><Reach phone={s.owner.phone} email={s.owner.email} hello={`Hello ${s.owner.name}, this is Proveo. To get requests from your website on WhatsApp, please press Yes on the message we sent to ${tel(s.wa.number)}. `} /></span></td></tr>)}</tbody></table> : <None title="No numbers yet">Owners add one on their Requests page.</None>}</Sheet>
      {off.length > 0 && <Sheet title="Open, but without WhatsApp" sub="Their requests wait on their page and in their email. A nudge can help."><ul className="chips">{off.map((s) => <li key={s.id}><Link className="btn slim" href={`/admin/websites/${s.id}`}>{s.name}</Link></li>)}</ul></Sheet>}
    </Page>
  );
}
