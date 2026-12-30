import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Resting, SiteView } from "@/components/site-view";
import { bySlug, clock, publicView } from "@/lib/clinics";
import { waReady } from "@/lib/requests";
import { addressOf, TEST } from "@/lib/config";
import { TRADE } from "@/lib/trades";
import type { Site } from "@/lib/types";

export const dynamic = "force-static";
export const revalidate = 60;
export const generateStaticParams = () => [];
const find = cache(async (slug: string) => { const c = await bySlug(slug); const v = c && publicView(c); return c && v ? { c, v } : null; });
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const f = await find((await params).slug);
  if (!f) return { title: "Not found", robots: { index: false } };
  const s = f.v.site, title = [s.name.en, s.kind.en].filter(Boolean).join(", ");
  const desc = (s.intro.en || s.tagline.en || title).slice(0, 180), url = `https://${addressOf(f.c.slug)}`;
  return { title, description: desc, metadataBase: new URL(url), alternates: { canonical: url }, robots: { index: f.v.open && !TEST && !f.c.demo, follow: true }, openGraph: { title, description: desc, url, siteName: s.name.en, locale: "en_IN", type: "website" }, formatDetection: { telephone: false } };
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** What the business is, in the words search engines use. Only from its own kind, never from praise or offers. */
const typeOf = (s: Site) => ({ clinic: "MedicalClinic", salon: /barber/i.test(s.kind.en) ? "HairSalon" : /nail/i.test(s.kind.en) ? "NailSalon" : "BeautySalon", classes: "EducationalOrganization", food: /cafe/i.test(s.kind.en) ? "CafeOrCoffeeShop" : /bak/i.test(s.kind.en) ? "Bakery" : "FoodEstablishment", gym: /yoga|gym|fitness|zumba/i.test(s.kind.en) ? "ExerciseGym" : "SportsActivityLocation", shop: /cloth|boutique|saree/i.test(s.kind.en) ? "ClothingStore" : "Store", home: /plumb/i.test(s.kind.en) ? "Plumber" : /paint/i.test(s.kind.en) ? "HousePainter" : "HomeAndConstructionBusiness", other: "LocalBusiness" })[s.trade];
const facts = (s: Site, slug: string) => JSON.stringify({
  "@context": "https://schema.org", "@type": typeOf(s), name: s.name.en, url: `https://${addressOf(slug)}`, telephone: s.phone, address: s.address.en, ...(s.map ? { hasMap: s.map } : {}), ...(s.photo ? { image: `https://${addressOf(slug)}/photo/${s.photo}` } : {}), ...(s.areas.length ? { areaServed: s.areas.map((a) => a.name.en).filter(Boolean) } : {}),
  ...(s.rates.some((r) => r.price !== null) && s.trade !== "clinic" ? { hasOfferCatalog: { "@type": "OfferCatalog", name: TRADE[s.trade].list, itemListElement: s.rates.filter((r) => r.price !== null && !r.out).slice(0, 40).map((r) => ({ "@type": "Offer", price: r.price, priceCurrency: "INR", itemOffered: { "@type": s.trade === "shop" ? "Product" : s.trade === "food" ? "MenuItem" : "Service", name: r.name.en } })) } } : {}),
  openingHoursSpecification: s.hours.flatMap((h, d) => h.map(([opens, closes]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAYS[d], opens, closes }))),
}).replace(/</g, "\\u003c");

export default async function ClinicPage({ params }: P) {
  const { slug } = await params, f = await find(slug);
  if (!f) notFound();
  if (!f.v.open) return <Resting site={f.v.site} />;
  return (<>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: facts(f.v.site, slug) }} />
    <SiteView site={f.v.site} slug={slug} now={clock(f.c)} ahead={TEST ? f.c.shift || 0 : 0} base={TEST ? `/site/${slug}` : ""} wa={waReady(f.c)} />
  </>);
}
