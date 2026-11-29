// Content for the spoken English test. Nothing here is secret: the candidate sees the sentences and prompts.
export type Tier = "easy" | "medium" | "hard";

export const SENTENCES: Record<Tier, string[]> = {
  easy: [
    "I usually reach the office by nine in the morning.",
    "Please send me the report before the meeting starts.",
    "Our team is working on a new project this month.",
    "The customer called to ask about his order.",
  ],
  medium: [
    "The manager asked everyone to submit their feedback by the end of the week.",
    "We need to improve our response time to keep our customers satisfied.",
    "She explained the new process clearly, and everyone understood the steps.",
    "The training session will begin at ten, so please be on time.",
  ],
  hard: [
    "Although the deadline was tight, the team delivered the project without compromising on quality.",
    "Please let me know if you require any further clarification regarding the proposal.",
    "Customer satisfaction has improved considerably since we introduced the new support system.",
    "Our department has consistently exceeded its targets despite the changes in the market.",
  ],
};

export const SPEAKING_PROMPTS = [
  "Tell us about your current or most recent job and what you do every day.",
  "Describe a problem you faced at work and how you solved it.",
  "What are your strengths, and how do they help you in your work?",
  "Describe a person you admire and explain why.",
  "Where do you see yourself in three years, and what are you doing to get there?",
  "Explain how you would handle an angry customer.",
];

export type EnglishItem =
  | { id: string; type: "read"; text: string }
  | { id: string; type: "repeat"; text: string }
  | { id: string; type: "speak"; text: string };

function pick<T>(arr: T[], n: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** 3 read-aloud sentences, 3 listen-and-repeat sentences (one of each difficulty, never the same sentence twice) and 2 speaking prompts. */
export function buildEnglishItems(): EnglishItem[] {
  const items: EnglishItem[] = [];
  const read: EnglishItem[] = [];
  const repeat: EnglishItem[] = [];
  (["easy", "medium", "hard"] as Tier[]).forEach((tier, i) => {
    const [a, b] = pick(SENTENCES[tier], 2);
    read.push({ id: `r${i + 1}`, type: "read", text: a });
    repeat.push({ id: `p${i + 1}`, type: "repeat", text: b });
  });
  const speak = pick(SPEAKING_PROMPTS, 2).map((text, i) => ({ id: `s${i + 1}`, type: "speak" as const, text }));
  items.push(...read, ...repeat, ...speak);
  return items;
}

export const SPEAK_SECONDS = 50;

export type EnglishResult = {
  kind: "english";
  overall: number;
  band: string;
  reading: number;
  repeating: number;
  speaking: { grammar: number; vocabulary: number; fluency: number; relevance: number; score: number; feedback: string };
  per_item: { id: string; type: string; score: number; heard: string }[];
  note: string;
};

export function englishBand(score: number) {
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Strong";
  if (score >= 55) return "Good";
  if (score >= 35) return "Developing";
  return "Basic";
}
