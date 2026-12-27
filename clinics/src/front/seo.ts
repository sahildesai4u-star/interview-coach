import { APP_HOST, BRAND, SUPPORT } from "../lib/config.ts";
import type { HandPage } from "./hand.ts";
// What the pages say about themselves to search engines. One business stands behind all of them, with one id.
export const SITE = `https://${APP_HOST}`;
export const business = {
  "@type": "ProfessionalService", "@id": `${SITE}/#business`, name: BRAND, alternateName: "Proveo", url: `${SITE}/`, email: SUPPORT, image: `${SITE}/front/img/og.png`, logo: `${SITE}/front/img/logo.png`,
  description: "Websites for small businesses, built by the owner with AI or by hand, and web apps and Razorpay payment setup.",
  areaServed: { "@type": "Country", name: "India" }, address: { "@type": "PostalAddress", addressLocality: "Navi Mumbai", addressRegion: "Maharashtra", addressCountry: "IN" },
  sameAs: ["https://www.linkedin.com/company/proveo-in", "https://www.instagram.com/proveo.in/"],
};
export const site = { "@type": "WebSite", "@id": `${SITE}/#website`, name: BRAND, url: `${SITE}/`, inLanguage: "en-IN", publisher: { "@id": business["@id"] } };
export const crumbs = (trail: [string, string][]) => ({ "@type": "BreadcrumbList", itemListElement: [["Home", "/"] as [string, string], ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path === "/" ? "/" : path}` })) });
const plain = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&ldquo;|&rdquo;/g, '"').trim();
/** The questions in a page's structured data are read from the page itself, so the two always match. */
export const faqIn = (body: string) => { const qa = [...body.matchAll(/<summary>([\s\S]*?)<\/summary><div><p>([\s\S]*?)<\/p><\/div>/g)]; return qa.length ? [{ "@type": "FAQPage", mainEntity: qa.map(([, q, a]) => ({ "@type": "Question", name: plain(q), acceptedAnswer: { "@type": "Answer", text: plain(a) } })) }] : []; };
export const handLd = (p: HandPage) => [
  ...(p.service ? [{ "@type": "Service", name: p.service.name, serviceType: p.service.name, description: p.desc, url: SITE + p.path, areaServed: { "@type": p.service.area, name: p.service.area === "State" ? "Maharashtra" : "Navi Mumbai" }, provider: business }] : []),
  ...(p.article ? [{ "@type": "Article", headline: p.article, description: p.desc, image: business.image, inLanguage: "en-IN", mainEntityOfPage: SITE + p.path, datePublished: "2026-12-26", dateModified: "2026-12-27", author: business, publisher: { "@id": business["@id"] } }] : []),
  crumbs(p.crumbs), ...faqIn(p.body),
];
