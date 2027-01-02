import type { CSSProperties } from "react";
import { LETTER } from "@/lib/looks";
import { LETTERS_FOR } from "@/lib/rich";
import type { LetterId, Rich, Site, TradeId, WorldId } from "@/lib/types";
import { vars } from "@/lib/worlds";
import { tokens } from "@/rich/colours";
import { IDEAS } from "@/rich/ideas";
import { Grow, Stage } from "./rich-stage";
import { Scene } from "./scenes";
/** A small likeness of a site's page, for the shopfront. It moves only while `alive`, or while someone points at it. */
export const Mini = ({ world, line, tone = 0, alive, first = "Ask for a time" }: { world: WorldId; line: string; tone?: 0 | 1; alive?: boolean; first?: string }) => (
  <div className={`mini ${alive ? "alive" : ""}`} style={vars(world, tone)} aria-hidden="true"><Scene world={world} /><div><b>{line}</b><p><span>{first}</span><span>Call</span></p></div></div>);

/** The colours a drawing needs, for a drawing that stands outside its own page. */
export const richVars = (r: Rich, letters: LetterId | "" = "") => { const t = tokens(r.family, r.light, false, r.seed), f = LETTER[(letters || LETTERS_FOR[r.family]) as Exclude<LetterId, "">]; return { ...Object.fromEntries(Object.entries(t).map(([k, v]) => [`--${k}`, v])), "--sky1": t.sk1, "--sky2": t.sk1, "--sky3": t.sk2, "--hi": t.say, "--btn": t.a, "--btnink": t.ak, "--disp": f.css, "--dw": f.weight } as CSSProperties; };
/** A drawn page, small. */
export const RichMini = ({ rich, trade, line, letters = "", alive, first = "Ask for a time", id }: { rich: Rich; trade: TradeId; line: string; letters?: LetterId | ""; alive?: boolean; first?: string; id: string }) => (
  <div className={`mini drawn fr-${rich.frame} ${alive ? "alive" : ""} ${IDEAS[rich.idea].wide ? "wide" : ""}`} style={richVars(rich, letters)} aria-hidden="true"><Stage rich={rich} trade={trade} moving={alive} id={`m${id}`} /><div><b>{line}</b><p><span>{first}</span><span>Call</span></p></div></div>);
/** Whatever a site looks like now, small. */
export const SiteMini = ({ site: s, line, id }: { site: Site; line: string; id: string }) => (s.rich ? <RichMini rich={s.rich} trade={s.trade} letters={s.letters} line={line} id={id} /> : <Mini world={s.world} tone={s.tone} line={line} />);
/** One piece of an idea on its own sky, small enough for a row of eight. */
export const Token = ({ rich, t = 0.7 }: { rich: Rich; t?: number }) => <Grow rich={rich} t={t} />;
