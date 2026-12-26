import { admit } from "@/lib/admin";
import { FEATURE_SWITCHES, type SwitchId } from "@/lib/config";
import { getSwitches } from "@/lib/switches";
import { siteSettings } from "@/lib/site-settings";
import { dayTime, within } from "@/lib/admin/ist";
import { Toggle } from "@/components/admin/act";
import { Page, Pill, Say, Sheet } from "@/components/admin/ui";

export default async function Switches() {
  const { admin, level } = await admit(), boss = level === "super", [on, { switch_back: back }, { data: did }] = await Promise.all([getSwitches(), siteSettings(), admin.from("admin_actions").select("action, details, created_at").in("action", ["switch_on", "switch_off"]).order("created_at", { ascending: false }).limit(60)]);
  const ids = Object.keys(FEATURE_SWITCHES) as SwitchId[], now = Date.now();
  const line = (id: SwitchId) => { const s = FEATURE_SWITCHES[id], till = back[id], live = on[id] || Boolean(till && Date.parse(till) <= now), last = did?.find((d) => (d.details as { id?: string } | null)?.id === id); return (
    <div className="sw" key={id}><div><b>{s.label.replace(" (₹)", "")}</b> {!live && <Pill tone="wait">{till ? `Off, back ${within(till, now)}` : "Off"}</Pill>}<p>{s.hint}{last && <> <span className="small">Last changed {dayTime(last.created_at)}.</span></>}</p></div>
      <Toggle on={live} act="switch.set" data={{ id }} label={s.label} disabled={!boss} ask={{ title: `Turn off ${s.label.replace(" (₹)", "").toLowerCase()}?`, text: s.hint, fields: [{ name: "till", label: "Turn it back on by itself", type: "datetime-local", hint: "Leave it empty to keep it off until you turn it on." }, { name: "note", label: "Why (for the log)" }], yes: "Turn off", tone: "bad" }} /></div>); };
  const off = ids.filter((id) => !on[id]).length;
  return (
    <Page title="Switches" sub={off ? `${off} thing${off > 1 ? "s are" : " is"} off right now. A change works at once, without a new release.` : "Everything is on. A change works at once, without a new release."}>
      {!boss && <Say>You can look here. Only a full admin can turn things on and off.</Say>}
      <Sheet flat title="For candidates"><div style={{ marginTop: 6 }}>{ids.filter((i) => FEATURE_SWITCHES[i].side === "candidate").map(line)}</div></Sheet>
      <Sheet flat title="For employers"><div style={{ marginTop: 6 }}>{ids.filter((i) => FEATURE_SWITCHES[i].side === "employer").map(line)}</div></Sheet>
    </Page>
  );
}
