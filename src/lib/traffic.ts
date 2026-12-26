import { SITE_HOST } from "@/lib/site";

/** Turns a UTM source or a referrer host into one simple channel name. Shared by the browser tracker and the server. */
export function channelFor(utmSource: string | null | undefined, refHost: string | null | undefined): string {
  const u = (utmSource || "").trim().toLowerCase().slice(0, 40);
  if (u) {
    if (["fb", "facebook", "instagram", "ig", "meta"].includes(u)) return "meta";
    return u.replace(/[^a-z0-9_.-]/g, "");
  }
  const h = (refHost || "").toLowerCase().replace(/^www\./, "");
  if (!h) return "direct";
  if (/(^|\.)google\./.test(h)) return "google";
  if (/(^|\.)bing\.com$|duckduckgo\.com$|yahoo\./.test(h)) return "search-other";
  if (/(facebook\.com|fb\.com|instagram\.com|l\.instagram\.com|m\.facebook\.com)$/.test(h)) return "meta";
  if (/linkedin\.com$|lnkd\.in$/.test(h)) return "linkedin";
  if (/whatsapp\.com$|wa\.me$/.test(h)) return "whatsapp";
  if (/t\.me$|telegram\./.test(h)) return "telegram";
  if (/reddit\.com$/.test(h)) return "reddit";
  if (/quora\.com$/.test(h)) return "quora";
  if (/youtube\.com$|youtu\.be$/.test(h)) return "youtube";
  if (/(^|\.)t\.co$|twitter\.com$|x\.com$/.test(h)) return "x";
  if (h !== SITE_HOST && /^(studio\.)?proveo\.in$/.test(h)) return h; // our other sites
  if (/proveo\.in$|vercel\.app$/.test(h)) return "direct";
  return h.slice(0, 60);
}
