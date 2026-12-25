import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/interview-guides";
import { GUIDES_UPDATED, PAGES_UPDATED, SITE } from "@/lib/seo";

/**
 * Every public page meant for search results, with the date it last changed. Pages that are private, unlisted or
 * still being tested stay out, and are not named here because this file is public.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, lastModified: string) => ({ url: `${SITE}${path}`, lastModified });
  return [
    ...["", "/hire", "/pricing", "/hire/pricing", "/start", "/start/practice", "/start/english-test", "/start/typing-test", "/start/cv-studio", "/start/hiring", "/try", "/gussa", "/colleges", "/about", "/contact"].map((p) => page(p, PAGES_UPDATED)),
    page("/interview-questions", GUIDES_UPDATED),
    ...GUIDES.map((g) => page(`/interview-questions/${g.slug}`, GUIDES_UPDATED)),
    page("/refund", "2026-12-25"),
    page("/privacy", "2026-12-25"),
    page("/terms", "2026-11-24"),
  ];
}
