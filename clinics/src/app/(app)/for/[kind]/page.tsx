import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { session } from "@/lib/session";
import { settings } from "@/lib/clinics";
import { ROOT } from "@/lib/config";
import { FRONT, tradeAt } from "@/lib/front-words";
import { TRADE } from "@/lib/trades";
import { TRADES } from "@/lib/types";
import { Foot, Head } from "../../chrome";
import { Rest } from "../../common";
import { sampleCards } from "@/lib/sample-of";
import { Shopfront } from "../../shopfront";
type P = { params: Promise<{ kind: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = tradeAt((await params).kind);
  if (!t) return { title: "Not found", robots: { index: false } };
  const w = FRONT[t], url = `/for/${w.path}`;
  return { title: { absolute: w.title }, description: w.desc, alternates: { canonical: url }, openGraph: { title: w.title, description: w.desc, url } };
}
/** The front page for one kind of business, with its own words, rules and questions. */
export default async function KindPage({ params }: P) {
  await connection();
  const t = tradeAt((await params).kind);
  if (!t) notFound();
  const [who, s] = await Promise.all([session(), settings()]);
  return (<>
    <Head who={s.accepting ? who : who ?? undefined} />
    <main className="home"><Shopfront cards={sampleCards()} key={t} root={ROOT} h1={FRONT[t].h1} start={t} fixed open={s.accepting} /><Rest trade={t} open={s.accepting} price={{ inr: s.priceInr, set: s.priceSet }} />
      <section className="band white kindlist"><div className="in"><h2>Something else?</h2><ul>{TRADES.filter((x) => x !== t).map((x) => <li key={x}><Link href={`/for/${FRONT[x].path}`}>{TRADE[x].label}</Link></li>)}</ul></div></section></main>
    <Foot />
  </>);
}
