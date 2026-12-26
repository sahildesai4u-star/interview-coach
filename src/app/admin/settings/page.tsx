import { admit } from "@/lib/admin";
import { PRICE_LIST, type PriceKey } from "@/lib/config";
import { getPromo } from "@/lib/pricing";
import { siteSettings } from "@/lib/site-settings";
import { DAY, dayKey, fullDay } from "@/lib/admin/ist";
import { Act } from "@/components/admin/act";
import { PriceForm } from "@/components/admin/price-form";
import { Page, Say, Sheet } from "@/components/admin/ui";

export default async function Prices() {
  const { level } = await admit(), boss = level === "super", [promo, { prices: own }] = await Promise.all([getPromo(), siteSettings()]);
  const list = (Object.keys(PRICE_LIST) as PriceKey[]).map((k) => ({ key: k, label: PRICE_LIST[k].label, start: PRICE_LIST[k].start, now: own[k] ?? PRICE_LIST[k].start, offer: !["firstReport", "weekPass", "verified", "kit"].includes(k) }));
  return (
    <Page title="Prices and offers" sub="A change shows on the site at once and counts for the next payment. What people already bought stays as it was.">
      {!boss && <Say>You can look here. Only a full admin can change prices.</Say>}
      <Sheet title={promo.active ? `${promo.pct}% off is running` : "No offer is running"} sub={promo.active ? `It ends by itself on ${fullDay(promo.endsAt!)} at 11:59 pm.` : "An offer shows a banner on the home page and crosses out the old prices."}>
        {boss && <div className="acts"><Act act="offer.start" className={promo.active ? "btn" : "btn main"} ask={{ title: promo.active ? "Change the offer" : "Start an offer", points: ["Reports, packs, the CV rewrite, ATS checks and English tests get cheaper", "The Week Pass, the certificate, the kit and the first report keep their price"], fields: [{ name: "pct", label: "Percent off", type: "number", min: 5, max: 90, value: promo.active ? promo.pct : 25, need: true }, { name: "till", label: "Last day", type: "date", need: true, min: dayKey(Date.now()), max: dayKey(Date.now() + 119 * DAY), value: dayKey(promo.active ? promo.endsAt! : Date.now() + 14 * DAY) }], yes: promo.active ? "Change it" : "Start the offer" }}>{promo.active ? "Change it" : "Start an offer"}</Act>{promo.active && <Act act="offer.stop" className="btn bad" ask={{ title: "End the offer now?", text: "Full prices come back at once.", yes: "End it", tone: "bad" }}>End now</Act>}</div>}
      </Sheet>
      <Sheet title="Prices" sub="In rupees. An empty box goes back to the first price."><PriceForm list={list} pct={promo.active ? promo.pct : 0} locked={!boss} /></Sheet>
    </Page>
  );
}
