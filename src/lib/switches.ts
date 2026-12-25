import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { FEATURE_SWITCHES, type SwitchId } from "@/lib/config";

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

export async function isOn(id: SwitchId) {
  return (await getSwitches())[id];
}
