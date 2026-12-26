// Sends a conversion to the ad and analytics tags, if they are switched on (see components/ad-tags.tsx).
// Does nothing when no tag IDs are set, so it is safe to call anywhere in the browser.

type Win = Window & { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void };

export type ConversionEvent = "try_scored" | "sign_up" | "purchase";

const META: Record<ConversionEvent, string> = { try_scored: "Lead", sign_up: "CompleteRegistration", purchase: "Purchase" };
const GOOGLE: Record<ConversionEvent, string> = { try_scored: "generate_lead", sign_up: "sign_up", purchase: "purchase" };

export function fireConversion(event: ConversionEvent, data: { value?: number; currency?: string; label?: string } = {}) {
  if (typeof window === "undefined") return;
  const w = window as Win;
  const params = data.value != null ? { value: data.value, currency: data.currency || "INR" } : {};
  try { w.fbq?.("track", META[event], { ...params, ...(data.label ? { content_name: data.label } : {}) }); } catch { /* tag blocked */ }
  try { w.gtag?.("event", GOOGLE[event], { ...params, ...(data.label ? { item_category: data.label } : {}) }); } catch { /* tag blocked */ }
  // Google Ads needs its own conversion label per action, set as NEXT_PUBLIC_GADS_<EVENT> = "AW-xxx/label".
  const ads = {
    try_scored: process.env.NEXT_PUBLIC_GADS_LEAD,
    sign_up: process.env.NEXT_PUBLIC_GADS_SIGNUP,
    purchase: process.env.NEXT_PUBLIC_GADS_PURCHASE,
  }[event];
  if (ads) try { w.gtag?.("event", "conversion", { send_to: ads, ...params }); } catch { /* tag blocked */ }
}

/** Where this browser first came from, as saved by the visit tracker. */
export function firstVisit(): { utm_source?: string; ref?: string } {
  try {
    const v = JSON.parse(window.localStorage.getItem("pv_first") || "{}");
    return { utm_source: typeof v.utm_source === "string" ? v.utm_source : undefined, ref: typeof v.ref === "string" ? v.ref : undefined };
  } catch {
    return {};
  }
}
