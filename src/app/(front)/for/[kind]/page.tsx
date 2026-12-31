import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { settings } from "@/lib/clinics";
import { ROOT } from "@/lib/config";
import { DOES } from "@/front/samples";
import { byMail, FRONT, tradeAt } from "@/lib/front-words";
import { sampleCards } from "@/lib/sample-of";
import { TRADE } from "@/lib/trades";
import type { TradeId } from "@/lib/types";
import { Gallery } from "@/front/gallery";
import { KindHero } from "@/front/kind-hero";
import { Faq, faqLd, How, KindList, Last, Leaves, PriceBand, priceLine, questions, Tap } from "@/front/parts";
import { Ld, Raw } from "@/front/raw";
import { business, crumbs, SITE } from "@/front/seo";
import { Shell } from "@/front/shell";
type P = { params: Promise<{ kind: string }> };
const SEEN = { clinic: "Three clinics", salon: "Three salons", classes: "Three classes", food: "Three kitchens", gym: "Three studios", shop: "Three shops", home: "Three home services", other: "Three small businesses" };
/** For search results, which cut a description at about 160 letters. The page itself says it in full. */
const BRIEF: Record<TradeId, string> = {
  clinic: "Your rate list, timings and doctors in English, Marathi and Hindi, at your own address. Built with AI, checked by a person, 14 days free once it is live.",
  salon: "A salon site with your service menu, prices that add up as people tick, and requests on WhatsApp. In English, Marathi and Hindi, checked by a person.",
  classes: "A site for tuition, coaching and hobby classes: batches by day, fees, teachers and demo requests on WhatsApp, in English, Marathi and Hindi.",
  food: "A menu with veg marks and prices, WhatsApp orders, table requests and your FSSAI number. For cafes, home bakers, tiffin services and small restaurants.",
  gym: FRONT.gym.desc,
  shop: "Your products with photos and prices, and a bag that writes the WhatsApp order. For boutiques, tailors, gift shops, stationery and groceries.",
  home: FRONT.home.desc,
  other: "A good, plain website for photographers, planners, makers and any small business, in English, Marathi and Hindi. Built with AI, checked by a person.",
};
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = tradeAt((await params).kind);
  if (!t) return { title: "Not found", robots: { index: false } };
  const w = FRONT[t], url = `/for/${w.path}`, brief = byMail(BRIEF[t]);
  return { title: { absolute: w.title }, description: brief, alternates: { canonical: url }, openGraph: { title: w.title, description: brief, url, images: ["/front/img/og.png"] } };
}
/** The front page for one kind of business, with its own words, rules and questions. */
export default async function KindPage({ params }: P) {
  await connection();
  const t = tradeAt((await params).kind);
  if (!t) notFound();
  const s = await settings(), price = { inr: s.priceInr, set: s.priceSet }, w = FRONT[t], qs = questions(t, price), url = `/for/${w.path}`;
  return (<Shell at={url} staged stick="build">
    <KindHero trade={t} h1={w.h1} desc={w.desc} root={ROOT} open={s.accepting} price={priceLine(price)} />
    <section className="gallery" id="samples" aria-labelledby="samples-h"><div className="wrap">
      <div className="work-head"><div><p className="label" data-reveal>Samples</p><h2 id="samples-h" data-reveal>{SEEN[t]}, <em className="it">none alike.</em></h2></div><p data-reveal>All three are made up. Yours gets a drawing, colours and an order of its own.</p></div>
      <Gallery cards={sampleCards()} does={DOES} start={t} fixed /></div></section>
    <How one />
    <Leaves trade={t} />
    <Tap />
    <PriceBand open={s.accepting} price={price} here="/" />
    {t === "clinic" && <Raw html={'<section class="aside-sec"><div class="wrap"><p class="callout soft">Rather have it done for you, with a printed rate board for the waiting room? See our <a href="/clinics">clinic pages built by hand</a>, or the <a href="/clinics/maharashtra-bill">plain guide to Maharashtra’s clinic bill</a>.</p></div></section>'} />}
    <Faq qs={qs} />
    <Last open={s.accepting} trade={t} />
    <KindList but={t} />
    <Ld graph={[{ "@type": "Service", name: w.title, description: w.desc, url: SITE + url, serviceType: TRADE[t].label, provider: business }, crumbs([[TRADE[t].label, url]]), faqLd(qs)]} />
  </Shell>);
}
