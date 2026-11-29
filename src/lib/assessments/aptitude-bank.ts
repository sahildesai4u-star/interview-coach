import "server-only";

// Aptitude questions with their answers. Server only: the answer key never reaches the browser.
export type AptSection = "numerical" | "logical" | "verbal";
export type AptQuestion = { id: string; section: AptSection; q: string; options: string[]; answer: number };

export const APT_BANK: AptQuestion[] = [
  // ---- Numerical
  { id: "n1", section: "numerical", q: "A shop adds a 25% markup to an item that costs ₹800. What is the selling price?", options: ["₹900", "₹1,000", "₹1,025", "₹1,200"], answer: 1 },
  { id: "n2", section: "numerical", q: "8 workers finish a job in 15 days. At the same rate, how many days will 12 workers take?", options: ["10", "12", "8", "9"], answer: 0 },
  { id: "n3", section: "numerical", q: "What is 15% of 240?", options: ["32", "36", "38", "40"], answer: 1 },
  { id: "n4", section: "numerical", q: "A train covers 180 km in 3 hours. At the same speed, how far will it go in 5 hours?", options: ["270 km", "300 km", "330 km", "360 km"], answer: 1 },
  { id: "n5", section: "numerical", q: "The ratio of boys to girls in a class is 3:2. If there are 30 students, how many are girls?", options: ["10", "12", "15", "18"], answer: 1 },
  { id: "n6", section: "numerical", q: "What is the average of 12, 18, 24 and 30?", options: ["20", "21", "22", "24"], answer: 1 },
  { id: "n7", section: "numerical", q: "A price falls from ₹500 to ₹400. What is the percentage decrease?", options: ["10%", "15%", "20%", "25%"], answer: 2 },
  { id: "n8", section: "numerical", q: "A sum of money doubles in 5 years at simple interest. What is the rate of interest per year?", options: ["10%", "15%", "20%", "25%"], answer: 2 },
  { id: "n9", section: "numerical", q: "What comes next in the series 2, 6, 12, 20, 30, ... ?", options: ["40", "42", "44", "48"], answer: 1 },
  { id: "n10", section: "numerical", q: "If 3x + 7 = 31, what is x?", options: ["6", "7", "8", "9"], answer: 2 },
  // ---- Logical
  { id: "l1", section: "logical", q: "All managers are employees. Some employees are trainers. Which statement MUST be true?", options: ["All trainers are managers", "Some managers are trainers", "All managers are employees", "No trainer is a manager"], answer: 2 },
  { id: "l2", section: "logical", q: "Find the next letter in the series: A, C, F, J, O, ...", options: ["T", "U", "V", "W"], answer: 1 },
  { id: "l3", section: "logical", q: "Which is the odd one out?", options: ["Apple", "Mango", "Potato", "Banana"], answer: 2 },
  { id: "l4", section: "logical", q: "Rohan is taller than Sameer. Sameer is taller than Tarun. Who is the shortest?", options: ["Rohan", "Sameer", "Tarun", "Cannot be determined"], answer: 2 },
  { id: "l5", section: "logical", q: "If each letter is replaced by its place in the alphabet (A=1, B=2, ...) and added, CAT = 24. What is DOG?", options: ["24", "26", "28", "30"], answer: 1 },
  { id: "l6", section: "logical", q: "Today is Wednesday. What day will it be after 100 days?", options: ["Thursday", "Friday", "Saturday", "Sunday"], answer: 1 },
  { id: "l7", section: "logical", q: "A is B's sister. B is C's father. How is A related to C?", options: ["Aunt", "Mother", "Sister", "Grandmother"], answer: 0 },
  { id: "l8", section: "logical", q: "What comes next in the series 3, 6, 11, 18, 27, ... ?", options: ["36", "38", "40", "42"], answer: 1 },
  { id: "l9", section: "logical", q: "\"If it rains, the match is cancelled.\" The match was NOT cancelled. What follows?", options: ["It did not rain", "It rained", "The match was played in the rain", "Nothing can be concluded"], answer: 0 },
  { id: "l10", section: "logical", q: "In a code, PEN is written QFO (each letter moves one step forward). How is BOX written?", options: ["CPY", "CPZ", "DPY", "ANW"], answer: 0 },
  // ---- Verbal
  { id: "v1", section: "verbal", q: "Choose the word closest in meaning to \"meticulous\".", options: ["Careless", "Careful and precise", "Quick", "Lazy"], answer: 1 },
  { id: "v2", section: "verbal", q: "Choose the opposite of \"scarce\".", options: ["Rare", "Plentiful", "Limited", "Costly"], answer: 1 },
  { id: "v3", section: "verbal", q: "Choose the correct sentence.", options: ["Neither of the candidates were ready.", "Neither of the candidates was ready.", "Neither of the candidates are ready.", "Neither of the candidates have been ready."], answer: 1 },
  { id: "v4", section: "verbal", q: "She has been working here ___ 2019.", options: ["since", "for", "from", "by"], answer: 0 },
  { id: "v5", section: "verbal", q: "Which spelling is correct?", options: ["Accomodation", "Accommodation", "Acommodation", "Accommodetion"], answer: 1 },
  { id: "v6", section: "verbal", q: "What does \"to burn the midnight oil\" mean?", options: ["To waste money", "To work late into the night", "To start a fire", "To leave early"], answer: 1 },
  { id: "v7", section: "verbal", q: "He is allergic ___ dust.", options: ["of", "to", "with", "from"], answer: 1 },
  { id: "v8", section: "verbal", q: "Which word means \"a person who speaks many languages\"?", options: ["Polyglot", "Orator", "Scholar", "Ambassador"], answer: 0 },
  { id: "v9", section: "verbal", q: "A support team cut customer waiting time by adding agents during peak hours. Which conclusion is best supported?", options: ["Peak hours have fewer customers", "More agents can reduce waiting when demand is high", "Agents slow down service", "Waiting time cannot be reduced"], answer: 1 },
  { id: "v10", section: "verbal", q: "Which sentence is correct?", options: ["He don't like coffee.", "She doesn't likes tea.", "They have finished the report.", "We was late."], answer: 2 },
];

export const APT_PER_SECTION = 5;
export const APT_MINUTES = 20;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 5 random questions from each section, in section order. Stores only ids. */
export function drawAptitudeIds(): string[] {
  const out: string[] = [];
  for (const s of ["numerical", "logical", "verbal"] as AptSection[]) {
    out.push(...shuffle(APT_BANK.filter((q) => q.section === s)).slice(0, APT_PER_SECTION).map((q) => q.id));
  }
  return out;
}

/** What the browser may see: no answers. */
export function publicAptitude(ids: string[]) {
  return ids
    .map((id) => APT_BANK.find((q) => q.id === id))
    .filter((q): q is AptQuestion => Boolean(q))
    .map((q) => ({ id: q.id, section: q.section, q: q.q, options: q.options }));
}

export type AptitudeResult = {
  kind: "aptitude";
  overall: number;
  band: string;
  correct: number;
  total: number;
  sections: { section: AptSection; correct: number; total: number; pct: number }[];
  unanswered: number;
};

export function scoreAptitude(ids: string[], answers: Record<string, number | null | undefined>): AptitudeResult {
  const sections = new Map<AptSection, { correct: number; total: number }>();
  let correct = 0;
  let unanswered = 0;
  for (const id of ids) {
    const q = APT_BANK.find((x) => x.id === id);
    if (!q) continue;
    const s = sections.get(q.section) || { correct: 0, total: 0 };
    s.total += 1;
    const a = answers[id];
    if (a === null || a === undefined) unanswered += 1;
    else if (a === q.answer) {
      s.correct += 1;
      correct += 1;
    }
    sections.set(q.section, s);
  }
  const total = [...sections.values()].reduce((n, s) => n + s.total, 0);
  const overall = total ? Math.round((correct / total) * 100) : 0;
  const band = overall >= 85 ? "Excellent" : overall >= 70 ? "Strong" : overall >= 50 ? "Average" : "Below average";
  return {
    kind: "aptitude",
    overall,
    band,
    correct,
    total,
    unanswered,
    sections: [...sections.entries()].map(([section, s]) => ({ section, correct: s.correct, total: s.total, pct: s.total ? Math.round((s.correct / s.total) * 100) : 0 })),
  };
}
