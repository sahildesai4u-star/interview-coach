import type { TradeId, Tri } from "../lib/types.ts";
/** The buttons in the drawings of the samples. */
export const ASK: Record<TradeId, Tri> = {
  clinic: { en: "Ask for a time", mr: "वेळ मागा", hi: "समय माँगें" }, salon: { en: "Ask for a time", mr: "वेळ मागा", hi: "समय माँगें" }, classes: { en: "Ask for a trial", mr: "डेमो क्लास मागा", hi: "डेमो क्लास माँगें" }, food: { en: "See the menu", mr: "मेनू पहा", hi: "मेन्यू देखें" },
  gym: { en: "Ask for a trial", mr: "ट्रायल मागा", hi: "ट्रायल माँगें" }, shop: { en: "See the shelf", mr: "वस्तू पहा", hi: "सामान देखें" }, home: { en: "Ask for a visit", mr: "भेट मागा", hi: "विज़िट माँगें" }, other: { en: "Ask for a time", mr: "वेळ मागा", hi: "समय माँगें" },
};
export const CALL: Tri = { en: "Call", mr: "कॉल करा", hi: "कॉल करें" };
