import type { LetterId, Rich, TradeId } from "@/lib/types";
import { FACTS } from "@/rich/idea-facts";
import { Grow, Stage } from "./rich-stage";
import { richVars } from "./rich-vars";
/** A drawn page, small. */
export const RichMini = ({ rich, trade, line, letters = "", alive, first = "Ask for a time", id }: { rich: Rich; trade: TradeId; line: string; letters?: LetterId | ""; alive?: boolean; first?: string; id: string }) => (
  <div className={`mini drawn fr-${rich.frame} ${alive ? "alive" : ""} ${FACTS[rich.idea].wide ? "wide" : ""}`} style={richVars(rich, letters)} aria-hidden="true"><Stage rich={rich} trade={trade} moving={alive} id={`m${id}`} /><div><b>{line}</b><p><span>{first}</span><span>Call</span></p></div></div>);
/** One piece of an idea on its own sky, small enough for a row of eight. */
export const Token = ({ rich, t = 0.7 }: { rich: Rich; t?: number }) => <Grow rich={rich} t={t} />;
