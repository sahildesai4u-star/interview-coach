import type { MetadataRoute } from "next";
import { APP_HOST, TEST } from "@/lib/config";
/** The front, the page for each kind and the samples are for everyone. People's own pages are not for search engines. */
export default function robots(): MetadataRoute.Robots {
  if (TEST) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/c/", "/my", "/desk", "/draft/", "/practice/", "/login/"] }, sitemap: `https://${APP_HOST}/sitemap.xml` };
}
