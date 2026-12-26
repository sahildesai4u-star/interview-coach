import "server-only";
import { TEST } from "./config";
import { googleUrl, isShort, readLink, weekFrom, type Period, type Spot } from "./maps-link";
import { phoneNumber } from "./rules";

// "Fill in from Google Maps". The clinic pastes its link, Google's own service is asked about that one place, and the answer goes to the
// clinic's screen and nowhere else. Google's terms allow only the place's number (place ID) to be kept, so nothing else is stored,
// nothing from Google is given to the AI, and no photo or review is copied. What the clinic ticks as its own details is then the clinic's.
const KEY = (process.env.GOOGLE_MAPS_KEY || "").trim();
export const mapsMode = (): "google" | "practice" | "off" => (KEY ? "google" : TEST ? "practice" : "off");

export type Found = { place: string; name: string; kind: string; address: string; phone: string; hours: [string, string][][] | null; website: string; map: string; reviews: string; closed: boolean; practice?: boolean };

/** Follows a short link, one step at a time and never away from Google. */
async function follow(u: URL): Promise<URL> {
  for (let i = 0; i < 5 && isShort(u); i++) {
    const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(6000), headers: { "user-agent": "Mozilla/5.0 (compatible; ProveoClinics)" } }).catch(() => null);
    const to = r?.headers.get("location"); await r?.body?.cancel().catch(() => null);
    const next = to ? googleUrl(new URL(to, u).toString()) : null;
    if (!next) break;
    u = next;
  }
  return u;
}

const HOST = "https://places.googleapis.com/v1";
async function ask<T>(path: string, mask: string, body?: unknown): Promise<T | null> {
  const r = await fetch(`${HOST}${path}`, { method: body ? "POST" : "GET", signal: AbortSignal.timeout(9000), headers: { "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": mask, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  if (!r?.ok) { console.error("Google Maps", r?.status, (await r?.text().catch(() => ""))?.slice(0, 160)); return null; }
  return (await r.json()) as T;
}
/** The place's number. Asking for numbers alone costs nothing. */
async function placeOf(s: Spot): Promise<string[]> {
  if (s.place) return [s.place];
  if (!s.name) return [];
  const r = await ask<{ places?: { id: string }[] }>("/places:searchText", "places.id", { textQuery: s.name, regionCode: "IN", pageSize: 3, ...(s.at ? { locationBias: { circle: { center: { latitude: s.at.lat, longitude: s.at.lng }, radius: 300 } } } : {}) });
  return (r?.places ?? []).map((p) => p.id).slice(0, s.cid ? 3 : 1);
}
type Place = { id: string; displayName?: { text?: string }; formattedAddress?: string; nationalPhoneNumber?: string; internationalPhoneNumber?: string; regularOpeningHours?: { periods?: Period[] }; websiteUri?: string; googleMapsUri?: string; googleMapsLinks?: { reviewsUri?: string }; primaryTypeDisplayName?: { text?: string }; businessStatus?: string };
const MASK = "id,displayName,formattedAddress,nationalPhoneNumber,internationalPhoneNumber,regularOpeningHours.periods,websiteUri,googleMapsUri,googleMapsLinks.reviewsUri,primaryTypeDisplayName,businessStatus";

export async function lookUp(link: string): Promise<{ found: Found } | { error: string }> {
  const first = googleUrl(link);
  if (!first) return { error: "This isn't a Google Maps link. Open your clinic in Google Maps, press Share and copy the link." };
  const u = await follow(first), s = readLink(u);
  if (mapsMode() === "practice") return { found: practice(s?.name || "Sunrise Family Clinic", link) };
  if (mapsMode() === "off") return { error: "This isn't switched on yet. You can fill in the details by hand." };
  if (!s) return { error: "This link doesn't point to one clinic. In Google Maps, tap your clinic's name first, then Share." };
  for (const id of await placeOf(s)) {
    const p = await ask<Place>(`/places/${encodeURIComponent(id)}?languageCode=en&regionCode=IN`, MASK);
    if (!p) continue;
    // With the place's number in the link, a neighbour with a similar name is not taken by mistake.
    if (s.cid && p.googleMapsUri && !p.googleMapsUri.includes(s.cid)) continue;
    return { found: { place: p.id, name: p.displayName?.text || "", kind: p.primaryTypeDisplayName?.text || "", address: p.formattedAddress || "", phone: phoneNumber(p.internationalPhoneNumber || p.nationalPhoneNumber), hours: weekFrom(p.regularOpeningHours?.periods), website: p.websiteUri || "", map: p.googleMapsUri || "", reviews: p.googleMapsLinks?.reviewsUri || "", closed: Boolean(p.businessStatus && p.businessStatus !== "OPERATIONAL") } };
  }
  return { error: "Google Maps didn't find a clinic for this link. In Google Maps, tap your clinic's name first, then Share." };
}

/** A made-up answer for test copies without a key. Every number starts with zeros and no such address exists. */
const practice = (name: string, link: string): Found => ({ practice: true, place: "", name, kind: "Medical clinic", address: "Shop 7, Practice Plaza, Sample Road, Nerul, Navi Mumbai, Maharashtra 400706", phone: "+910000000077",
  hours: [[], ...Array.from({ length: 5 }, () => [["10:00", "13:30"], ["18:00", "21:00"]] as [string, string][]), [["10:00", "14:00"]]], website: "", map: googleUrl(link)?.toString() || "", reviews: "https://search.google.com/local/reviews?placeid=practice", closed: false });
