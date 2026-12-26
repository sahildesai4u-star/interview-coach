import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { FEATURE_SWITCHES, type SwitchId } from "@/lib/config";
import { maintenanceNow, siteSettings } from "@/lib/site-settings";
import { freePaused } from "@/lib/budget";

export type Switches = Record<SwitchId, boolean>;

async function load(): Promise<Switches> {
  const all = Object.fromEntries(Object.entries(FEATURE_SWITCHES).map(([k, s]) => [k, !("startsOff" in s)])) as Switches;
  try {
    const { data } = await createAdminClient().from("app_settings").select("value").eq("key", "switches").maybeSingle();
    const v = (data?.value || {}) as Partial<Record<SwitchId, boolean>>;
    for (const k of Object.keys(all) as SwitchId[]) if (typeof v[k] === "boolean") all[k] = v[k] as boolean;
  } catch {
    /* default: everything on, except switches marked startsOff */
  }
  return all;
}

/** Feature switches, cached for a minute and refreshed immediately when an admin changes one. */
export const getSwitches = unstable_cache(load, ["feature-switches"], { revalidate: 60, tags: ["switches"] });

/** What nobody should start while the site is paused. The rest, like downloads already paid for, carries on. */
const PAUSED: SwitchId[] = ["audio_interviews", "video_interviews", "ats_checks", "cv_rewrite", "english_test", "typing_test", "gussa_test", "kit_sales", "employer_screening", "employer_invites", "employer_direct_invites", "employer_aptitude", "employer_english", "employer_typing", "employer_online_payments"];

export async function isOn(id: SwitchId) {
  const [all, s] = await Promise.all([getSwitches(), siteSettings()]);
  if (PAUSED.includes(id) && maintenanceNow(s.maintenance) === "on") return false;
  // The free call pauses when this month's AI budget is used up, if the owner chose that.
  if (id === "gussa_test" && (await freePaused())) return false;
  // A switch that was turned off "until" a time is on again from then.
  return all[id] || Boolean(s.switch_back[id] && Date.parse(s.switch_back[id]) <= Date.now());
}
