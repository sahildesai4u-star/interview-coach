import type { Weeks } from "@/lib/admin/numbers";
import { Bars } from "./bars";
import { Ic } from "./icons";
import { Down, Ledger, Page, Sheet } from "./ui";
/** Twelve weeks of numbers, on either side. */
export function Weekly({ weeks, side }: { weeks: Weeks; side: "interviews" | "websites" }) {
  const show = (key: string) => weeks.metrics.find((m) => m.key === key)!, big = side === "interviews" ? ["income", "signups"] : ["income", "applied"];
  return (
    <Page title="Week by week" sub="A week runs from Monday to Sunday, India time. This week is still filling up." actions={<><Down what={`weekly-${side}`}>Excel</Down><a className="btn" href={`/api/admin/weekly-picture?side=${side}`} download={`proveo-${side}-week.png`}><Ic n="image" size={19} />Save as picture</a></>}>
      <Sheet flat><Ledger rows={weeks.metrics.map((m) => ({ ...m, values: m.values.slice(-8) }))} /></Sheet>
      <div className="cols even">{big.map((k) => { const m = show(k); return <Sheet key={k} title={`${m.label}, last 12 weeks`}><Bars money={m.money} what="each week" days={m.values.map((v, i) => ({ label: weeks.labels[i].split(" to ")[0], long: weeks.labels[i], value: v }))} /></Sheet>; })}</div>
    </Page>
  );
}
