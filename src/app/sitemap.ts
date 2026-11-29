import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
  const paths = ["", "/?for=employers", "/pricing", "/about", "/contact", "/terms", "/privacy", "/refund", "/login"];
  return paths.map((p) => ({ url: `${site}${p}`, lastModified: new Date() }));
}
