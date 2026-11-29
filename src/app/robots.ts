import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dashboard", "/interview/", "/results/", "/test/", "/invite/", "/share/", "/employers/", "/onboarding", "/unsubscribe"] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
