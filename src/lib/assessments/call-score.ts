import "server-only";
import { gradeCustomerCalls } from "@/lib/claude";
import { scenarioById, type CallAnswers, type CallItems, type CallResult, type CallSkills } from "./call-scenarios";

export type { CallResult, CallSkills };

const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
const avg = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : 0);
const SKILL_KEYS = ["opening", "empathy", "problem_solving", "clarity", "call_control"] as const;
// Handling the problem and the customer's feelings matter most on a live floor.
const WEIGHTS: Record<(typeof SKILL_KEYS)[number], number> = { opening: 0.15, empathy: 0.25, problem_solving: 0.25, clarity: 0.2, call_control: 0.15 };

export function callBand(score: number) {
  return score >= 85 ? "Strong" : score >= 70 ? "Good" : score >= 55 ? "Fair" : "Needs practice";
}
export function callVerdict(score: number): CallResult["verdict"] {
  return score >= 70 ? "Ready for live calls" : score >= 55 ? "Ready with training" : "Not ready yet";
}

export async function scoreCall(items: CallItems, answers: CallAnswers): Promise<CallResult> {
  const logs = (answers.calls || []).filter((c) => c && items.scenarios.includes(c.scenario));
  const spokenAny = logs.some((c) => c.turns.some((t) => t.who === "agent" && t.text.trim().split(/\s+/).length >= 3));
  const zero: CallSkills = { opening: 0, empathy: 0, problem_solving: 0, clarity: 0, call_control: 0 };

  const calls: CallResult["calls"] = [];
  let strengths: string[] = [];
  let improve: string[] = [];
  if (spokenAny) {
    const input = logs.map((c) => {
      const s = scenarioById(c.scenario)!;
      return { title: s.title, brief: s.brief, goodHandling: s.goodHandling, lang: items.lang, turns: c.turns };
    });
    const g = await gradeCustomerCalls(input);
    logs.forEach((c, i) => {
      const raw = g.calls[i]?.scores || zero;
      const skills = Object.fromEntries(SKILL_KEYS.map((k) => [k, clamp(raw[k])])) as CallSkills;
      const agentTurns = c.turns.filter((t) => t.who === "agent");
      calls.push({
        scenario: c.scenario,
        title: scenarioById(c.scenario)!.title,
        score: Math.round(SKILL_KEYS.reduce((sum, k) => sum + skills[k] * WEIGHTS[k], 0)),
        skills,
        summary: String(g.calls[i]?.summary || "").slice(0, 400),
        evidence: String(g.calls[i]?.evidence || "").slice(0, 300),
        agent_turns: agentTurns.length,
        typed_turns: agentTurns.filter((t) => t.typed).length,
        transcript: c.turns,
      });
    });
    strengths = (g.strengths || []).slice(0, 3).map((s) => String(s).slice(0, 300));
    improve = (g.improve || []).slice(0, 3).map((s) => String(s).slice(0, 300));
  } else {
    for (const c of logs) calls.push({ scenario: c.scenario, title: scenarioById(c.scenario)?.title || c.scenario, score: 0, skills: zero, summary: "No spoken answers were captured in this call.", evidence: "", agent_turns: 0, typed_turns: 0, transcript: c.turns });
  }
  // A call that was never taken counts as zero, so skipping a call can't raise the score.
  for (const id of items.scenarios) {
    if (!calls.some((c) => c.scenario === id)) calls.push({ scenario: id, title: scenarioById(id)?.title || id, score: 0, skills: zero, summary: "This call was not taken.", evidence: "", agent_turns: 0, typed_turns: 0, transcript: [] });
  }

  const skills = Object.fromEntries(SKILL_KEYS.map((k) => [k, avg(calls.map((c) => c.skills[k]))])) as CallSkills;
  const overall = avg(calls.map((c) => c.score));
  const typed = calls.reduce((n, c) => n + c.typed_turns, 0);
  const said = calls.reduce((n, c) => n + c.agent_turns, 0);
  return {
    kind: "call",
    overall,
    band: callBand(overall),
    verdict: callVerdict(overall),
    lang: items.lang,
    skills,
    calls,
    strengths,
    improve,
    availability: answers.availability || null,
    ...(typed && said && typed / said >= 0.5 ? { flagged: `${typed} of ${said} answers were typed instead of spoken, so clarity of speech couldn't be judged fully.` } : {}),
    note: "Scored by AI from what the speech recogniser heard in two practice calls. Accent is never judged. Use it to decide who to call first, alongside your own judgement.",
  };
}
