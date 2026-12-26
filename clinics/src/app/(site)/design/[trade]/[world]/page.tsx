import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TRADES_OK } from "@/lib/trades";
import { allDesigns, FULL_SAMPLE, sampleOf } from "@/lib/sample-of";
import { looksFor } from "@/lib/samples-rich";
import { Design } from "./design";

export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = allDesigns;
type P = { params: Promise<{ trade: string; world: string }> };
const at = async (p: P["params"]) => { const { trade: t, world } = await p, trade = TRADES_OK(t); if (!trade) return null; const list = looksFor(trade, FULL_SAMPLE(trade)), i = list.findIndex((x) => x.id === world); return i < 0 ? null : { trade, list, i }; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const a = await at(params); return { title: `${a ? a.list[a.i].name.en : "Design"}, a sample`, robots: { index: false } }; }

/** One made-up business at full size, with everything on the page working. */
export default async function DesignPage({ params }: P) {
  const a = await at(params), s = a && sampleOf(a.trade, a.list[a.i].id); if (!a || !s) notFound();
  const near = (n: number) => { const x = a.list[(a.i + n + a.list.length) % a.list.length]; return { id: `${a.trade}/${x.id}`, name: x.name.en }; };
  return <Design site={s} now={Date.now()} title={s.name.en} back={near(-1)} next={near(1)} />;
}
