import { admit } from "@/lib/admin";
import { bannerNow, maintenanceNow, siteSettings } from "@/lib/site-settings";
import { words } from "@/lib/wording";
import { dayTime, within } from "@/lib/admin/ist";
import { Act } from "@/components/admin/act";
import { BannerForm } from "@/components/admin/banner-form";
import { Page, Pill, Say, Sheet } from "@/components/admin/ui";

const local = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(0, 16) : "");
export default async function Notices() {
  const { level } = await admit(), boss = level === "super", { banner, maintenance: m } = await siteSettings(), up = bannerNow(banner), st = maintenanceNow(m), heading = await words("site.maintenance");
  return (
    <Page title="Notice and maintenance" sub="A line on top of the interview site, and a planned pause for bigger work.">
      {!boss && <Say>You can look here. Only a full admin can change these.</Say>}
      <Sheet title={<>Notice {up ? <Pill tone="good">On the site</Pill> : <Pill>Not shown</Pill>}</>} sub={up ? (banner.till ? `It comes down by itself ${within(banner.till)}.` : "It stays until you take it down.") : "For news like a holiday, a new feature or a known problem."}>
        <BannerForm b={{ ...banner, till: local(banner.till) }} up={up} locked={!boss} />
      </Sheet>
      <Sheet title={<>Pause the site {st === "on" ? <Pill tone="bad">Paused now</Pill> : st === "planned" ? <Pill tone="wait">Planned</Pill> : <Pill tone="good">Open</Pill>}</>} sub="Visitors see a calm page and can't start or pay for anything. You can still use the site and this admin, and nobody loses an interview they already began.">
        {st !== "off" && <p style={{ marginBottom: 14 }}>{st === "on" ? "Paused since" : "Starts"} <b>{dayTime(m.from!)}</b>{m.till ? <>, opens <b>{dayTime(m.till)}</b></> : ", with no end time"}. Visitors read: “{heading}” {m.text}</p>}
        {boss && <div className="acts">{st !== "off" && <Act act="maintenance.stop" className="btn good" ask={{ title: st === "on" ? "Open the site now?" : "Cancel the planned pause?", yes: st === "on" ? "Open it" : "Cancel the pause", tone: "good" }}>{st === "on" ? "Open the site" : "Cancel the pause"}</Act>}
          <Act act="maintenance.save" className={st === "off" ? "btn" : "btn"} ask={{ title: st === "off" ? "Pause the interview site" : "Change the pause", fields: [{ name: "now", label: "When", type: "choice", options: [["later", "At a time"], ["now", "Right now"]] }, { name: "from", label: "Starts", type: "datetime-local", value: st === "planned" ? local(m.from) : "", hint: "India time. Not needed for “Right now”." }, { name: "till", label: "Opens again", type: "datetime-local", value: local(m.till), hint: "Leave it empty to open it yourself." }, { name: "text", label: "What visitors read", type: "area", rows: 2, long: 300, value: m.text || "We're making Proveo better. Your interviews and reports are safe." }], word: "PAUSE", yes: "Save the pause", tone: "bad" }}>{st === "off" ? "Plan a pause" : "Change it"}</Act></div>}
      </Sheet>
    </Page>
  );
}
