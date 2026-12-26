import { admit } from "@/lib/admin";
import { dayStart, fullDay, inr } from "@/lib/admin/ist";
import { overview } from "@/lib/websites";
import type { Overview } from "@/lib/websites-types";
import { Act, Toggle } from "@/components/admin/act";
import { Facts, None, Page, Pill, Say, Sheet, type Tone } from "@/components/admin/ui";
import { Away } from "@/components/admin/web-bits";

const SET: Record<string, [Tone, string]> = { on: ["good", "Connected"], live: ["good", "Real payments"], test: ["wait", "Test"], practice: ["wait", "Practice"], off: ["bad", "Not connected"] };
const parts = (h: Overview["health"]): [string, string, string][] => [
  ["Razorpay Autopay", "Takes the monthly payment", h.pay], ["Email", "Every step, from the support address", h.mail], ["WhatsApp", "Requests to owners, answers to visitors", h.whatsapp], ["Google Maps", "Fills in timings and address from a link", h.maps], ["Google sign-in", "Owners can sign in without a code", h.google], ["AI", "Writes and changes the sites", h.ai ? "on" : "off"], ["Storage", "Sites, photos and requests", h.storage ? "on" : "off"],
];
export default async function Rules() {
  const { level } = await admit(), o = await overview(), boss = level === "super";
  if ("error" in o) return <Away title="Price and rules" why={o.error} />;
  const { settings: s } = o, paying = o.sites.filter((x) => x.autopay === "on"), old = paying.filter((x) => x.priceInr !== s.priceInr).length;
  return (
    <Page title="Price and rules" sub="What a website costs, who can apply, and the days that count.">
      {!s.priceSet && <Say tone="wait"><b>This price is still a suggestion.</b> Set it once, even to the same number, so that it is your decision.</Say>}
      <div className="cols even">
        <Sheet title="Price a month" action={boss ? <Act act="web.price" className={s.priceSet ? "btn slim" : "btn slim main"} ask={{ title: "Price a month", points: ["Everyone who starts Autopay from now on pays this", `${paying.length} site${paying.length === 1 ? "" : "s"} on Autopay keep${paying.length === 1 ? "s" : ""} the price they agreed to`, "Above ₹15,000, UPI asks for a PIN every month"], fields: [{ name: "price", label: "Rupees a month", type: "number", need: true, min: 99, max: 15000, value: s.priceInr }], yes: "Set the price" }}>{s.priceSet ? "Change" : "Set the price"}</Act> : undefined}><p className="big num">{inr(s.priceInr)}</p>{old > 0 && <p className="quiet">{old} site{old === 1 ? " pays" : "s pay"} an older price.</p>}</Sheet>
        <Sheet title="Applications"><div className="sw" style={{ padding: 0 }}><div><b>{s.accepting ? "Open" : "Closed"}</b><p>{s.accepting ? "Anyone with a business we build for can start a site." : "People can leave their name, but not start a site."}</p></div><Toggle on={s.accepting} act="web.accepting" label="Applications are open" disabled={!boss} ask={{ title: "Close applications?", points: ["New people can only leave their name", "Everyone who has applied goes on as before"], yes: "Close them" }} /></div></Sheet>
      </div>
      <Sheet title="The promises" sub="These numbers are printed on the front page, in the emails and in the terms, so they change together in a new version of the site and not here. For one business, you can add free days on its own page."><Facts of={[["Free days", `${s.trialDays}, from the moment the owner turns the site on`], ["Your answer", `within ${s.approvalDays} working days`], ["After a failed payment", `open for ${s.graceDays} more days`]]} /></Sheet>
      <Sheet flat title="Days that don't count" sub="Weekends never count. Add a day when nobody checks sites, and new promises skip it. Promises already made stay." action={boss ? <Act act="web.holiday" className="btn slim" ask={{ title: "Add a day off", fields: [{ name: "day", label: "Day", type: "date", need: true }, { name: "name", label: "What is it?", need: true, long: 60, place: "Holi, a family wedding" }], yes: "Add it" }}>Add a day</Act> : undefined}>{s.holidays.length ? <table className="tbl"><thead><tr><th>Day</th><th>What</th><th /></tr></thead><tbody>{s.holidays.slice(0, 40).map((h) => <tr key={h.day}><td><b>{fullDay(dayStart(h.day) + 43_200_000)}</b></td><td>{h.name}</td><td className="r">{h.ours && boss ? <Act act="web.holiday" data={{ remove: h.day }} className="link">Remove</Act> : ""}</td></tr>)}</tbody></table> : <None title="No days off ahead" />}</Sheet>
      <Sheet flat title="What the website builder is connected to">{parts(o.health).map(([n, w, v]) => <div key={n} className="sw"><div><b>{n}</b><p>{w}</p></div><Pill tone={SET[v][0]}>{SET[v][1]}</Pill></div>)}</Sheet>
    </Page>
  );
}
