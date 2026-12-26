import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

// What the owner can change from the admin without a new release: the notice on top of the site, planned maintenance,
// the wording of emails, prices, and the AI budget. Each is one row in app_settings.

export type Banner = { on: boolean; text: string; link: string; linkLabel: string; tone: "note" | "good" | "warn"; who: "all" | "candidates" | "employers"; till: string | null };
export type Maintenance = { from: string | null; till: string | null; text: string };
export type Budget = { monthInr: number; warnPct: number; stopFree: boolean };
export type SavedReply = { id: string; title: string; body: string };

export const NO_BANNER: Banner = { on: false, text: "", link: "", linkLabel: "", tone: "note", who: "all", till: null };
export const NO_MAINTENANCE: Maintenance = { from: null, till: null, text: "" };
export const NO_BUDGET: Budget = { monthInr: 0, warnPct: 80, stopFree: false };

type All = { banner: Banner; maintenance: Maintenance; wording: Record<string, string>; prices: Record<string, number>; ai_budget: Budget; saved_replies: SavedReply[]; switch_back: Record<string, string> };
export type SettingKey = keyof All;
const EMPTY: All = { banner: NO_BANNER, maintenance: NO_MAINTENANCE, wording: {}, prices: {}, ai_budget: NO_BUDGET, saved_replies: [], switch_back: {} };

async function load(): Promise<All> {
  try {
    const { data } = await createAdminClient().from("app_settings").select("key, value").in("key", Object.keys(EMPTY));
    const got = Object.fromEntries((data || []).map((r) => [r.key, r.value])) as Partial<All>;
    return Object.fromEntries((Object.keys(EMPTY) as SettingKey[]).map((k) => [k, Array.isArray(EMPTY[k]) ? (got[k] ?? EMPTY[k]) : { ...EMPTY[k], ...(got[k] as object) }])) as All;
  } catch {
    return EMPTY;
  }
}
/** Kept for a minute, and read again at once when the admin changes something. */
export const siteSettings = unstable_cache(load, ["site-settings"], { revalidate: 60, tags: ["site-settings"] });

export async function saveSetting<K extends SettingKey>(key: K, value: All[K]) {
  const { error } = await createAdminClient().from("app_settings").upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw new Error("This couldn't be saved. Please try again.");
  revalidateTag("site-settings");
  if (key === "prices") revalidateTag("prices");
  if (key === "switch_back" || key === "maintenance") revalidateTag("switches");
}

export function maintenanceNow(m: Maintenance, now = Date.now()): "on" | "planned" | "off" {
  if (!m.from) return "off";
  const from = Date.parse(m.from), till = m.till ? Date.parse(m.till) : Infinity;
  return now >= till ? "off" : now >= from ? "on" : "planned";
}
export const bannerNow = (b: Banner, now = Date.now()) => b.on && Boolean(b.text.trim()) && (!b.till || Date.parse(b.till) > now);
