import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { FEATURE_SWITCHES, type SwitchId } from "@/lib/config";

export type Switches = Record<SwitchId, boolean>;

async function load(): Promise<Switches> {
  const all = Object.fromEntries(Object.keys(FEATURE_SWITCHES).map((k) => [k, true])) as Switches;
  try {
    const { data } = await createAdminClient().from("app_settings").select("value").eq("key", "switches").maybeSingle();
    const v = (data?.value || {}) as Partial<Record<SwitchId, boolean>>;
    for (const k of Object.keys(all) as SwitchId[]) if (v[k] === false) all[k] = false;
  } catch {
    /* default: everything on */
  }
  return all;
}

/** Feature switches, cached for a minute and refreshed immediately when an admin changes one. */
export const getSwitches = unstable_cache(load, ["feature-switches"], { revalidate: 60, tags: ["switches"] });

export async function isOn(id: SwitchId) {
  return (await getSwitches())[id];
}
