import type { Metadata } from "next";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/config";
import { OLD_SITE, SITE } from "@/lib/site";

export { SITE };
export const STUDIO = "https://studio.proveo.in";

/** Proveo's own pages, used in the footer and in the site's structured data. Never add a personal profile here. */
export const SOCIAL = {
  linkedin: "https://www.linkedin.com/company/proveo-in",
  instagram: "https://www.instagram.com/proveo.in/",
} as const;

/** The date the public pages last changed in a way a reader would notice. Shown on the guides and sent in the sitemap. */
export const PAGES_UPDATED = "2026-12-26";
export const GUIDES_UPDATED = "2026-12-26";

export function longDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/**
 * Title, description, address and share card for one public page, so search results and shared links show that page
 * and not the home page. Search results cut titles at about 60 characters and descriptions at about 160.
 * Set ownImage on a page that has its own opengraph-image file.
 */
export function seo({ title, description, path, type = "website", ownImage = false, index = true }: { title: string; description: string; path: string; type?: "website" | "article"; ownImage?: boolean; index?: boolean }): Metadata {
  const images = ownImage ? undefined : [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Proveo: prove you're ready, hire with proof." }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type, siteName: APP_NAME, locale: "en_IN", ...(images ? { images } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(images ? { images: ["/opengraph-image"] } : {}) },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

/* ---------- structured data: only facts the pages themselves show. No ratings or reviews. ---------- */

// Proveo, the organisation, is described at proveo.in. This site is one of the things it runs.
const ORG_ID = `${OLD_SITE}/#organization`;

export const organization = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: APP_NAME,
  url: OLD_SITE,
  logo: { "@type": "ImageObject", url: `${SITE}/proveo-logo.png`, width: 512, height: 512 },
  description: "Proveo runs AI interview practice for job seekers in India, a first-round hiring tool for employers, and a website service for small businesses.",
  ...(SUPPORT_EMAIL ? { email: SUPPORT_EMAIL } : {}),
  address: { "@type": "PostalAddress", addressLocality: "Navi Mumbai", addressRegion: "Maharashtra", addressCountry: "IN" },
  areaServed: { "@type": "Country", name: "India" },
  sameAs: Object.values(SOCIAL),
  subOrganization: { "@type": "Organization", name: "Proveo Studio", url: STUDIO },
};

export const website = { "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: APP_NAME, inLanguage: "en-IN", publisher: { "@id": ORG_ID } };

export function graph(...items: object[]) {
  return { "@context": "https://schema.org", "@graph": items };
}

export function breadcrumbs(...trail: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [["Home", ""] as [string, string], ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path}` })),
  };
}

export function faqPage(items: [question: string, answer: string][]) {
  return { "@type": "FAQPage", mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
}

export { ORG_ID };
