import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dashboard", "/interview/", "/results/", "/test/", "/invite/", "/share/", "/employers/", "/onboarding", "/unsubscribe"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
