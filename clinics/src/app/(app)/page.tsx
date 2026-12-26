import type { Metadata } from "next";
import { connection } from "next/server";
import { session } from "@/lib/session";
import { settings } from "@/lib/clinics";
import { APP_HOST, BRAND, ROOT, SUPPORT } from "@/lib/config";
import { Foot, Head } from "./chrome";
import { Rest } from "./common";
import { sampleCards } from "@/lib/sample-of";
import { Shopfront } from "./shopfront";
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  await connection();
  const [who, s] = await Promise.all([session(), settings()]);
  return (<>
    <Head who={s.accepting ? who : who ?? undefined} />
    <main className="home"><Shopfront cards={sampleCards()} root={ROOT} h1="Put your shop’s board up on the internet" start="salon" open={s.accepting} /><Rest trade="salon" open={s.accepting} price={{ inr: s.priceInr, set: s.priceSet }} front /></main>
    <Foot />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": [
      { "@type": "Organization", "@id": `https://${APP_HOST}/#organization`, name: "Proveo", url: `https://${APP_HOST}/`, email: SUPPORT, areaServed: "IN", address: { "@type": "PostalAddress", addressLocality: "Navi Mumbai", addressRegion: "Maharashtra", addressCountry: "IN" } },
      { "@type": "WebSite", name: BRAND, url: `https://${APP_HOST}/`, publisher: { "@id": `https://${APP_HOST}/#organization` }, inLanguage: "en-IN" },
      { "@type": "Service", name: "Websites for small businesses", provider: { "@id": `https://${APP_HOST}/#organization` }, areaServed: "IN", description: "A website in English, Marathi and Hindi at its own address, built by AI from the owner’s prices and timings and checked by a person." }] }) }} />
  </>);
}
