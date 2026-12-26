import "server-only";
import { gradeSpeaking } from "@/lib/claude";
import { englishBand, type EnglishItem, type EnglishResult } from "./english-content";

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

/** Share of the reference words that were said in order, reduced a little for extra words. 0-100. */
export function sentenceAccuracy(reference: string, heard: string) {
  const a = norm(reference);
  const b = norm(heard);
  if (!a.length || !b.length) return 0;
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const lcs = dp[a.length][b.length];
  return Math.round((100 * lcs) / Math.max(a.length, b.length));
}

const avg = (n: number[]) => (n.length ? Math.round(n.reduce((x, y) => x + y, 0) / n.length) : 0);

export async function scoreEnglish(items: EnglishItem[], answers: Record<string, string>): Promise<EnglishResult> {
  const per_item: EnglishResult["per_item"] = [];
  const reading: number[] = [];
  const repeating: number[] = [];
  for (const it of items) {
    if (it.type === "speak") continue;
    const heard = String(answers[it.id] || "").slice(0, 600);
    const score = sentenceAccuracy(it.text, heard);
    (it.type === "read" ? reading : repeating).push(score);
    per_item.push({ id: it.id, type: it.type, score, heard });
  }

  const speakItems = items.filter((i) => i.type === "speak");
  const speakAnswers = speakItems.map((i) => ({ id: i.id, prompt: i.text, text: String(answers[i.id] || "").trim().slice(0, 2500) }));
  const anySpoken = speakAnswers.some((a) => a.text.split(/\s+/).filter(Boolean).length >= 3);
  let speaking: EnglishResult["speaking"] = { grammar: 0, vocabulary: 0, fluency: 0, relevance: 0, score: 0, feedback: "No spoken answers were captured." };
  if (anySpoken) {
    const g = await gradeSpeaking(speakAnswers);
    const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
    const grammar = clamp(g.grammar);
    const vocabulary = clamp(g.vocabulary);
    const fluency = clamp(g.fluency);
    const relevance = clamp(g.relevance);
    speaking = { grammar, vocabulary, fluency, relevance, score: Math.round(grammar * 0.3 + vocabulary * 0.25 + fluency * 0.25 + relevance * 0.2), feedback: g.feedback.slice(0, 600) };
  }
  for (const a of speakAnswers) per_item.push({ id: a.id, type: "speak", score: -1, heard: a.text });

  const r = avg(reading);
  const p = avg(repeating);
  const overall = Math.round(r * 0.25 + p * 0.25 + speaking.score * 0.5);
  return {
    kind: "english",
    overall,
    band: englishBand(overall),
    reading: r,
    repeating: p,
    speaking,
    per_item,
    note: "Scored from what the speech recogniser heard, so background noise and a weak microphone can lower reading and repeating scores. Spoken answers are judged on grammar, vocabulary, fluency of expression and relevance, not on accent.",
  };
}
