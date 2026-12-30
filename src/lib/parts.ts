import { TRADE } from "./trades.ts";
import type { SectionId, TradeId } from "./types.ts";
/** What each part of the page is called in front of its owner. */
export const PART_NAME: Record<SectionId, string> = { timings: "Timings and asking for a time", services: "Services", rates: "Rate list", doctors: "Doctors", photos: "Photos", offers: "Offers", batches: "Batches and the week", areas: "Where you go", praise: "Customers’ words", good: "Good to know", faq: "Questions people ask", finder: "A question that helps people choose", plan: "Plan before a date", find: "Address and map" };
export const partName = (t: TradeId, x: SectionId) => ({ rates: TRADE[t].list, doctors: TRADE[t].staff, timings: TRADE[t].asks === "batch" || !TRADE[t].asks ? "Timings" : PART_NAME.timings, batches: t === "gym" ? "Classes and the week" : PART_NAME.batches } as Partial<Record<SectionId, string>>)[x] ?? PART_NAME[x];
