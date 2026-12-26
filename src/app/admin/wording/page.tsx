import { admit } from "@/lib/admin";
import { siteSettings } from "@/lib/site-settings";
import { WORDING, type WordingKey } from "@/lib/wording";
import { WordingBox } from "@/components/admin/wording-box";
import { Page, Say, Sheet } from "@/components/admin/ui";
const EXAMPLE: Record<string, string> = { role: " for Team Leader", ticket: "A41F2C" };
export default async function Wording() {
  const { level } = await admit(), { wording: own } = await siteSettings(), keys = Object.keys(WORDING) as WordingKey[], groups = [...new Set(keys.map((k) => WORDING[k].group))];
  return (
    <Page title="Wording" sub="The words in emails and on the site that you can change yourself. A word in {brackets} is filled in when it is sent.">
      {level !== "super" && <Say>You can look here. Only a full admin can change wording.</Say>}
      {groups.map((g) => <Sheet key={g} title={g}><div className="form" style={{ gap: 26 }}>{keys.filter((k) => WORDING[k].group === g).map((k) => <WordingBox key={k} id={k} label={WORDING[k].label} first={WORDING[k].text} own={own[k] || ""} fill={Object.fromEntries((WORDING[k].fill as readonly string[]).map((f) => [f, EXAMPLE[f] || "example"]))} long={"long" in WORDING[k]} locked={level !== "super"} />)}</div></Sheet>)}
    </Page>
  );
}
