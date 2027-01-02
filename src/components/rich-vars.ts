import type { CSSProperties } from "react";
import { LETTER } from "@/lib/looks";
import type { LetterId, Rich } from "@/lib/types";
import { tokens } from "@/rich/colours";
import { LETTERS_FOR } from "@/rich/letters-for";
/** The colours a drawing needs, for a drawing that stands outside its own page. Say `ours` only where every word is from our own samples: then the
 *  small "Show" faces come first. `--full` is always the whole lettering, for a name that someone types. */
export const richVars = (r: Rich, letters: LetterId | "" = "", ours = false) => { const t = tokens(r.family, r.light, false, r.seed), f = LETTER[(letters || LETTERS_FOR[r.family]) as Exclude<LetterId, "">]; return { ...Object.fromEntries(Object.entries(t).map(([k, v]) => [`--${k}`, v])), "--sky1": t.sk1, "--sky2": t.sk1, "--sky3": t.sk2, "--hi": t.say, "--btn": t.a, "--btnink": t.ak, "--disp": ours ? f.css.replace(/^"([^"]+)"/, '"$1 Show", "$1"') : f.css, "--full": f.css, "--dw": f.weight } as CSSProperties; };
