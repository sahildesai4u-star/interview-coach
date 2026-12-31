import type { Metadata } from "next";
import { connection } from "next/server";
import { settings } from "@/lib/clinics";
import { APP_HOST, BRAND, ROOT } from "@/lib/config";
import { sampleCards } from "@/lib/sample-of";
import { Gallery } from "@/front/gallery";
import { Hero } from "@/front/hero";
import { FaqAll, faqLd, Fit, How, KindList, Last, Marquee, PriceBand, priceLine, questions, Statement, Tap, Ways, Work } from "@/front/parts";
import { Ld } from "@/front/raw";
import { DOES, frontSamples } from "@/front/samples";
import { business, site } from "@/front/seo";
import { Shell } from "@/front/shell";

const title = `Websites for small businesses in India | ${BRAND}`, description = "A website in English, Marathi and Hindi for your clinic, salon, class, cafe, gym, shop or service. Build it yourself with AI, or have us build it for you.";
export const metadata: Metadata = { title: { absolute: title }, description, alternates: { canonical: "/" }, openGraph: { title, description, url: "/", images: ["/front/img/og.png"] } };

export default async function Home() {
  await connection();
  const s = await settings(), price = { inr: s.priceInr, set: s.priceSet }, qs = questions("other", price, true);
  return (<Shell at="/" staged stick="build">
    <Hero samples={frontSamples()} start="salon" root={ROOT} open={s.accepting} price={priceLine(price)} />
    <Statement />
    <Ways open={s.accepting} price={price} />
    <section className="gallery" id="samples" aria-labelledby="samples-h"><div className="wrap">
      <div className="work-head"><div><p className="label" data-reveal>Samples</p><h2 id="samples-h" data-reveal>No two sites <em className="it">look the same.</em></h2></div><p data-reveal>AI reads what you tell it and picks a drawing, a place, the light and the colours. It checks what others like you already have.</p></div>
      <Gallery cards={sampleCards()} does={DOES} start="salon" /></div></section>
    <How />
    <Tap />
    <Marquee />
    <Work />
    <Fit open={s.accepting} price={price} />
    <PriceBand open={s.accepting} price={price} />
    <FaqAll price={price} />
    <Last open={s.accepting} />
    <KindList />
    <Ld graph={[business, site, { "@type": "Service", name: "A website you build yourself with AI", provider: { "@id": business["@id"] }, areaServed: { "@type": "Country", name: "India" }, url: `https://${APP_HOST}/`, description: "The owner gives prices and timings, AI builds a website in English, Marathi and Hindi at its own address, and a person checks it before it opens.", ...(price.set ? { offers: { "@type": "Offer", price: price.inr, priceCurrency: "INR", description: "A month, after 14 free days that start when the site goes live. Cancel any time" } } : {}) }, faqLd(qs)]} />
  </Shell>);
}
