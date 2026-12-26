import { SAMPLES } from "./samples.ts";
import { TRADE_SAMPLES } from "./samples-trades.ts";
import { TRADE } from "./trades.ts";
import type { Site, TradeId, WorldId } from "./types.ts";
/** A made-up business in one design, for the full-size samples. */
export function sampleOf(trade: TradeId, world: WorldId): Site {
  if (trade !== "clinic") return { ...TRADE_SAMPLES[trade], world, clock: false };
  const from = world === "mela" || world === "kites" ? SAMPLES.patang : world === "sealink" ? SAMPLES.setu : SAMPLES.sunrise;
  return { ...from, world, clock: false, photo: "", logo: "", photos: [], motion: "lively", name: { en: "Your Clinic’s Name", mr: "तुमच्या क्लिनिकचे नाव", hi: "आपके क्लिनिक का नाम" } };
}
/** Every design page there is: each kind, with the drawings that suit it. */
export const allDesigns = () => (Object.keys(TRADE) as TradeId[]).flatMap((trade) => TRADE[trade].worlds.map((world) => ({ trade, world })));
