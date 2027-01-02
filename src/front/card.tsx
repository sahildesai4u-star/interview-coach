"use client";
import type { CSSProperties } from "react";
import { richVars } from "@/components/mini";
import { Stage } from "@/components/rich-stage";
import { LANGS, type Lang, type Rich, type TradeId, type Tri } from "@/lib/types";
import { IDEAS } from "@/rich/ideas";

/** What the front pages show of one sample: its drawing, its first line and a few of its prices. */
export type FrontSample = { trade: TradeId; id: string; name: Tri; line: Tri; intro: Tri; rich: Rich; rows: { name: Tri; price: string }[] };
const TAB: Record<Lang, string> = { en: "EN", mr: "मराठी", hi: "हिंदी" };
export const ASK: Record<TradeId, Tri> = {
  clinic: { en: "Ask for a time", mr: "वेळ मागा", hi: "समय माँगें" }, salon: { en: "Ask for a time", mr: "वेळ मागा", hi: "समय माँगें" }, classes: { en: "Ask for a trial", mr: "डेमो क्लास मागा", hi: "डेमो क्लास माँगें" }, food: { en: "See the menu", mr: "मेनू पहा", hi: "मेन्यू देखें" },
  gym: { en: "Ask for a trial", mr: "ट्रायल मागा", hi: "ट्रायल माँगें" }, shop: { en: "See the shelf", mr: "वस्तू पहा", hi: "सामान देखें" }, home: { en: "Ask for a visit", mr: "भेट मागा", hi: "विज़िट माँगें" }, other: { en: "Ask for a time", mr: "वेळ मागा", hi: "समय माँगें" },
};
export const CALL: Tri = { en: "Call", mr: "कॉल करा", hi: "कॉल करें" };
export const wide = (r: Rich) => Boolean(IDEAS[r.idea].wide);

/** One sample site as a card: the name on top, the drawing with its first line, prices, and the address below. */
export function SiteCard({ s, id, name, lang, onLang, plate, note, moving, rows = 3, kind }: { s: Pick<FrontSample, "trade" | "rich" | "line" | "rows">; id: string; name: string; lang: Lang; onLang?: (l: Lang) => void; plate: string; note?: string; moving: boolean; rows?: number; kind?: string }) {
  return (
    <div className="scard" style={richVars(s.rich) as CSSProperties}>
      <div className="sc-top"><span className="sc-name"><i aria-hidden="true" /><b>{name}</b></span>
        {onLang ? <span className="rc-tabs" role="group" aria-label="Language of the sample">{LANGS.map((l) => <button key={l} type="button" lang={l} aria-pressed={l === lang} aria-label={l === "en" ? "English" : undefined} onClick={() => onLang(l)}>{TAB[l]}</button>)}</span> : kind && <span className="sc-kind">{kind}</span>}</div>
      <div className={`sc-pic mini ${moving ? "alive" : ""} ${wide(s.rich) ? "wide" : ""}`} key={`${s.trade}${s.rich.idea}${s.rich.cast}`} aria-hidden="true"><Stage rich={s.rich} trade={s.trade} moving={moving} id={id} /><div className="sc-say" lang={lang}><b key={lang}>{s.line[lang]}</b><p><span>{ASK[s.trade][lang]}</span><span>{CALL[lang]}</span></p></div></div>
      {rows > 0 && <ul className="sc-rows" lang={lang}>{s.rows.slice(0, rows).map((r) => <li key={r.name.en}><span>{r.name[lang]}</span><b>{r.price}</b></li>)}</ul>}
      <div className="sc-foot"><span className="sc-plate">{plate}</span>{note && <span>{note}</span>}</div>
    </div>);
}
