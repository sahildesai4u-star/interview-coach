import type { MetadataRoute } from "next";
import { APP_HOST } from "@/lib/config";
import { FRONT } from "@/lib/front-words";
import { TRADES } from "@/lib/types";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...TRADES.map((t) => `/for/${FRONT[t].path}`), "/interest", "/terms", "/privacy"].map((p) => ({ url: `https://${APP_HOST}${p}` }));
}
