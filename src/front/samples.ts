import { FRONT } from "../lib/front-words.ts";
import { FULL_SAMPLE, sampleOf } from "../lib/sample-of.ts";
import { TRADES, type Rate, type TradeId } from "../lib/types.ts";
import type { FrontSample } from "./card.tsx";
/** The sample that opens the page of each kind. The drawing always stands on the right, where the hero has room for it. */
const FIRST: Record<TradeId, string> = { clinic: "neem", salon: "veni", classes: "kites", food: "chai", gym: "surya", shop: "sarees", home: "house", other: "camera" };
const money = (n: number, from?: boolean) => `₹${n.toLocaleString("en-IN")}${from ? "+" : ""}`;
export const frontSample = (trade: TradeId, id = FIRST[trade]): FrontSample => {
  const s = sampleOf(trade, id) ?? FULL_SAMPLE(trade), rates = s.rates.filter((r): r is Rate & { price: number } => r.price !== null);
  const rows = (s.batches.length ? s.batches.filter((b) => b.fee !== null).map((b) => ({ name: b.name, price: money(b.fee!) })) : rates.map((r) => ({ name: r.name, price: money(r.price, r.from) }))).slice(0, 3);
  return { trade, id, name: s.name, line: s.tagline, intro: s.intro, rich: { ...s.rich!, frame: "right" }, rows };
};
export const frontSamples = () => Object.fromEntries(TRADES.map((t) => [t, frontSample(t)])) as Record<TradeId, FrontSample>;
/** What each kind gets, in three lines. */
export const DOES = Object.fromEntries(TRADES.map((t) => [t, { path: FRONT[t].path, does: FRONT[t].does }])) as Record<TradeId, { path: string; does: [string, string][] }>;
