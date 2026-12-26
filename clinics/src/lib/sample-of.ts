import { SAMPLES } from "./samples.ts";
import { TRADE_SAMPLES } from "./samples-trades.ts";
import { LOOK_IDS, lookOf, looksFor } from "./samples-rich.ts";
import type { Rich, Site, TradeId } from "./types.ts";
/** The made-up business of each kind that the samples are built on. */
export const FULL_SAMPLE = (trade: TradeId): Site => (trade === "clinic" ? { ...SAMPLES.sunrise, photo: "", logo: "", photos: [], motion: "lively" } : TRADE_SAMPLES[trade]);
/** One of the sample sites at full size. */
export const sampleOf = (trade: TradeId, look: string): Site | null => { const s = lookOf(FULL_SAMPLE(trade), look); return s && { ...s, clock: false }; };
/** Every sample page there is. */
export const allDesigns = () => (Object.keys(LOOK_IDS) as TradeId[]).flatMap((trade) => LOOK_IDS[trade].map((world) => ({ trade, world })));
export type SampleCard = { id: string; name: string; line: string; rich: Rich };
/** What the front page needs of each sample, so that the samples themselves stay on the server. */
export const sampleCards = () => Object.fromEntries((Object.keys(LOOK_IDS) as TradeId[]).map((t) => [t, looksFor(t, FULL_SAMPLE(t)).map((x): SampleCard => ({ id: x.id, name: x.name.en, line: x.tagline.en, rich: x.rich }))])) as Record<TradeId, SampleCard[]>;
