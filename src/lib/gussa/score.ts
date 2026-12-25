import { type ReplyKind, type Skills, type Turn } from "./shared";

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(Number(n) || 0)));
// Solving the problem and the customer's feelings matter most on a live floor.
const WEIGHT: Record<keyof Skills, number> = { opening: 0.14, empathy: 0.26, solving: 0.28, clarity: 0.16, control: 0.16 };

export function cleanSkills(s: Skills): Skills {
  return { opening: clamp(s.opening), empathy: clamp(s.empathy), solving: clamp(s.solving), clarity: clamp(s.clarity), control: clamp(s.control) };
}

/** Four fifths is how the call was handled, one fifth is how far the customer actually calmed down. */
export function overall(skills: Skills, start: number, final: number, replies: number) {
  const handled = (Object.keys(WEIGHT) as (keyof Skills)[]).reduce((n, k) => n + skills[k] * WEIGHT[k], 0);
  const calmed = clamp(((start - final) / Math.max(1, start - 15)) * 100);
  const raw = handled * 0.8 + calmed * 0.2;
  // One lucky line isn't a handled call.
  return clamp(Math.min(raw, replies <= 1 ? 45 : replies === 2 ? 70 : 100));
}

/** How far one reply can move the customer, by the kind of reply it was. */
const MOVES: Record<ReplyKind, [number, number]> = { helped: [-26, -4], polite: [-10, 0], empty: [0, 6], wrong: [6, 22] };

/** The meter reads as cause and effect: it can't fall for a reply that annoyed him, or rise for one that helped. */
export function nextTemper(now: number, wanted: number, kind: ReplyKind) {
  const [down, up] = MOVES[kind] || [-26, 22];
  return clamp(clamp(wanted, now + down, now + up), 4, 100);
}

export const youTurns = (turns: Turn[]) => turns.filter((t) => t.who === "you");

const SHOWS_GENDER = /\b(rah[ai]|\w+t[ai])\s+(hoon|hun|hu|hoo)\b|\w+ung[ai]\b|(रह[ाी]|त[ाी])\s*ह(ूँ|ूं)|(ूंग|ूँग|ऊंग|ऊँग)[ाी]/i;

/** Hindi verbs carry the speaker's gender. If the caller never showed theirs, a line written for them uses "hum" instead of guessing. */
export function neutral(line: string, theirWords: string) {
  if (!SHOWS_GENDER.test(line) || SHOWS_GENDER.test(theirWords)) return line;
  return line
    .replace(/\brah[ai]\s+(hoon|hun|hu|hoo)\b/gi, "rahe hain")
    .replace(/\b(\w+t)[ai]\s+(hoon|hun|hu|hoo)\b/gi, "$1e hain")
    .replace(/(\w+?)ung[ai]\b/gi, "$1enge")
    .replace(/\bmain?\b/g, "hum").replace(/\bMain?\b/g, "Hum")
    .replace(/\bmaine\b/g, "humne").replace(/\bMaine\b/g, "Humne");
}
