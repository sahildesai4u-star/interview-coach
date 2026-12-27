import { admit } from "@/lib/admin";
import { BILLING_GRACE_DAYS, ORG_PLANS, type OrgPlan } from "@/lib/config";
import { inr } from "@/lib/admin/ist";
import { Tabs } from "@/components/admin/employer-tabs";
import { Page, Sheet } from "@/components/admin/ui";
export default async function Plans() {
  await admit();
  return (
    <Page title="Plan guide" sub="What each plan gives and how billing works. Prices are before GST."><Tabs now="plans" />
      <Sheet flat><table className="tbl stackable"><thead><tr><th>Plan</th><th className="r">Price</th><th className="r">Interviews</th><th className="r">CVs</th><th className="r">Logins</th><th>Extra use</th></tr></thead><tbody>{(Object.keys(ORG_PLANS) as OrgPlan[]).map((k) => { const p = ORG_PLANS[k]; return <tr key={k}><td><b>{p.label}</b><small>{p.bestFor}</small></td><td className="r" data-l="Price">{p.priceInr ? `${inr(p.priceInr)}${p.period === "month" ? " a month" : " once"}` : k === "enterprise" ? "Agreed" : "Free"}</td><td className="r" data-l="Interviews">{p.interviews || (k === "enterprise" ? "Agreed" : "None")}</td><td className="r" data-l="CVs">{p.screens ? p.screens.toLocaleString("en-IN") : k === "enterprise" ? "Agreed" : "None"}</td><td className="r" data-l="Logins">{p.seats}</td><td data-l="Extra use">{p.overInterview ? <span>{inr(p.overInterview)} an interview, <span style={{ whiteSpace: "nowrap" }}>{inr(p.overScreen)} a CV</span></span> : "Stops at the limit"}</td></tr>; })}</tbody></table></Sheet>
      <Sheet title="How billing works"><ul className="line">{["A month is paid in advance. The next payment date is the end of the month that is paid.", `When a payment is missed, they can work for ${BILLING_GRACE_DAYS} more days. After that, old reports still open but new work stops.`, "A plan change asked for by an employer happens on the next billing date by itself. The ticket lets you talk to them first.", "When someone cancels, they keep access to the end of the month they paid for. There is no refund for that month.", "Extra use is added to the next payment.", "Giving more time, an own price or a waived month is never shown to the employer."].map((t) => <li key={t}>{t}</li>)}</ul></Sheet>
    </Page>
  );
}
