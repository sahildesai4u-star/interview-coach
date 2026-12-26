import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WORLD } from "@/lib/worlds";
import { TRADE, TRADES_OK } from "@/lib/trades";
import { allDesigns, sampleOf } from "@/lib/sample-of";
import type { WorldId } from "@/lib/types";
import { Design } from "./design";

export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = allDesigns;
type P = { params: Promise<{ trade: string; world: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: `${WORLD[(await params).world as WorldId]?.name ?? "Design"}, a sample`, robots: { index: false } }; }

/** One design at full size, with a made-up business of that kind in it. */
export default async function DesignPage({ params }: P) {
  const p = await params, trade = TRADES_OK(p.trade), list = trade ? TRADE[trade].worlds : [], i = list.indexOf(p.world as WorldId);
  if (!trade || i < 0) notFound();
  const w = list[i], near = (n: number) => { const id = list[(i + n + list.length) % list.length]; return { id: `${trade}/${id}`, name: WORLD[id].name }; };
  return <Design site={sampleOf(trade, w)} now={Date.now()} title={WORLD[w].name} tones={WORLD[w].toneNames} back={near(-1)} next={near(1)} />;
}
