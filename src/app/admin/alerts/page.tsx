import Link from "next/link";
import { admit } from "@/lib/admin";
import { ago } from "@/lib/admin/ist";
import { pulse } from "@/lib/admin/pulse";
import { Act } from "@/components/admin/act";
import { None, Page, Pill, Sheet } from "@/components/admin/ui";
export default async function Alerts() {
  const p = await pulse(await admit());
  return (
    <Page title="Alerts" sub="What may need you, on both tabs. An alert goes away by itself once it is dealt with.">
      <Sheet flat>{p.alerts.length ? <table className="tbl stackable"><tbody>{p.alerts.map((a) => <tr key={a.id}><td><Link href={a.href}>{a.title}</Link><small>{a.text}</small></td><td data-l="Tab">{a.side === "websites" ? "Websites" : a.side === "both" ? "Both" : "Interviews"}</td><td data-l="Since"><Pill tone={a.tone}>{ago(a.at)}</Pill></td><td><div className="acts"><Link className="btn slim main" href={a.href}>{a.go}</Link><Act act="alerts.done" data={{ id: a.id }} className="btn slim">Hide</Act></div></td></tr>)}</tbody></table> : <None title="Nothing needs you right now" />}</Sheet>
      <Sheet title="What raises an alert"><ul className="line">{["A payment that was taken but not delivered, or an email that didn't go out", "A ticket, an employer request or an enquiry without an answer. It turns red after a day", "A site waiting for approval. It turns red past the promised day", "A failed Autopay payment, or free days ending without Autopay", "A daily job that failed, or a new problem on the site", "The AI budget reaching the percent you set", "A privacy request, which turns red two days before its due day"].map((t) => <li key={t}>{t}</li>)}</ul></Sheet>
    </Page>
  );
}
