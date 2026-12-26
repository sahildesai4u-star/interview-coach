import type { Question } from "@/lib/claude";

/** Small seeded random generator, so "same questions for everyone" draws are repeatable per role. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFrom(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function shuffle<T>(list: T[], rnd: () => number) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Picks `count` questions from a bank so that EVERY skill area is covered at least once (if count allows),
 * then fills the rest from different areas. Returned in a mixed order. Pure function: same rnd → same draw.
 */
export function drawFromBank(bank: Question[], count: number, rnd: () => number = Math.random): Question[] {
  const byArea = new Map<string, Question[]>();
  for (const q of bank) {
    const key = q.area || "General";
    byArea.set(key, [...(byArea.get(key) || []), q]);
  }
  const pools = shuffle([...byArea.values()].map((qs) => shuffle(qs, rnd)), rnd);
  const picked: Question[] = [];
  // Round-robin across areas: one from each area first, then a second from each, and so on.
  for (let round = 0; picked.length < Math.min(count, bank.length); round++) {
    let added = false;
    for (const pool of pools) {
      if (picked.length >= count) break;
      if (pool[round]) {
        picked.push(pool[round]);
        added = true;
      }
    }
    if (!added) break;
  }
  return shuffle(picked, rnd);
}

/** Builds one candidate's interview: intro, drawn bank questions, then CV follow-ups. Ids are renumbered. */
export function buildCandidateQuestions(input: {
  bank: Question[];
  drawCount: number;
  mode: "random" | "fixed";
  roleId: string;
  intro: string;
  followUps: { question: string; what_good_looks_like: string }[];
}): Question[] {
  const rnd = input.mode === "fixed" ? mulberry32(seedFrom(input.roleId)) : Math.random;
  const drawn = drawFromBank(input.bank, input.drawCount, rnd);
  const out: Omit<Question, "id">[] = [
    { type: "intro", area: "Introduction", question: input.intro, what_good_looks_like: "A clear, relevant summary of experience and genuine motivation for this role." },
    ...drawn.map(({ type, area, question, what_good_looks_like }) => ({ type, area, question, what_good_looks_like })),
    ...(input.mode === "fixed" ? [] : input.followUps.map((f) => ({ type: "experience" as const, area: "CV follow-up", ...f }))),
  ];
  return out.map((q, i) => ({ ...q, id: `q${i + 1}` }));
}
