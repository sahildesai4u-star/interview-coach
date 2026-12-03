import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/interview-guides";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
  const paths = ["", "/?for=employers", "/pricing", "/pricing?for=employers", "/interview-questions", ...GUIDES.map((g) => `/interview-questions/${g.slug}`), "/about", "/contact", "/terms", "/privacy", "/refund"];
  return paths.map((p) => ({ url: `${site}${p}`, lastModified: new Date() }));
}
