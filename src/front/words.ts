import { LETTER } from "../lib/looks.ts";
import { LETTERS_FOR } from "../lib/rich.ts";
import { LANGS, type Lang, type LetterId, type Tri } from "../lib/types.ts";
import { SPOKEN_LETTER } from "../rich/spot-for.ts";
import { ASK, CALL } from "./ask.ts";
import { CLINICS } from "./hand.ts";
import { frontSamples } from "./samples.ts";
// The Marathi and Hindi words on our own pages that never change, by the lettering they stand in. scripts/letters.py keeps only what these need
// in the "Labels" and "Show" faces, so a visitor doesn't fetch a whole alphabet for one word. Run it again when tests/letters.test.ts asks for it.
type Word = { t: string; l: Lang };
const DEVA = /[\u0900-\u097F]/, TABS: Tri = { en: "", mr: "मराठी", hi: "हिंदी" };
/** With the language of the word, and as plain text on an English page: a few forms differ. */
const both = (t: string, l: Lang): Word[] => (DEVA.test(t) ? [{ t, l }, { t, l: "en" }] : []);
const tri = (x: Tri) => LANGS.flatMap((l) => both(x[l], l));
const tidy = (w: Word[]) => [...new Map(w.map((x) => [x.l + x.t, x])).values()].sort((a, b) => (a.l + a.t < b.l + b.t ? -1 : 1));
/** The rate card on the clinics page: each of its parts says its language first. */
const card = () => CLINICS.body.split(/lang="(?=(?:en|mr|hi)")/).slice(1).flatMap((x) => [...x.matchAll(/>([^<]*)/g)].flatMap((m) => both(m[1].trim(), x.slice(0, 2) as Lang)));
export function words() {
  const show: Record<string, Word[]> = { "Hind 400": [], "Hind 600": tri(TABS).concat(tri(CALL)), Noto: [...tri(TABS), ...card()] };
  for (const s of Object.values(frontSamples())) {
    const f = LETTER[LETTERS_FOR[s.rich.family] as Exclude<LetterId, "">].css.match(/"([^"]+)"/)![1];
    (show[f] ??= []).push(...tri(s.line), ...tri(s.name)); show["Hind 400"].push(...tri(s.intro)); show["Hind 600"].push(...tri(ASK[s.trade])); show.Noto.push(...tri(s.name), ...s.rows.flatMap((r) => tri(r.name)));
  }
  return { labels: tidy([...tri(TABS), ...Object.values(SPOKEN_LETTER).flatMap((t) => LANGS.flatMap((l) => both(t, l)))]), show: Object.fromEntries(Object.entries(show).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, tidy(v)])) };
}
