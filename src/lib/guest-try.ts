import { GUIDES, guideBySlug } from "@/lib/interview-guides";

// "Try 2 questions" for visitors who haven't signed up. The questions come from the role guides,
// so asking them costs nothing; only the short scoring call uses the AI.

export type TryQuestion = { id: "a" | "b"; q: string };
export type TryRole = { slug: string; role: string; short: string };

export const GENERAL_ROLE: TryRole = { slug: "general", role: "Any job", short: "Any job" };

export const TRY_ROLES: TryRole[] = [...GUIDES.map((g) => ({ slug: g.slug, role: g.role, short: g.short })), GENERAL_ROLE];

/** The two questions for a role: the opener, then the first question of the guide's second section (usually a situation). */
export function tryQuestions(slug: string): { role: TryRole; questions: TryQuestion[] } {
  const g = guideBySlug(slug);
  if (!g) {
    return {
      role: GENERAL_ROLE,
      questions: [
        { id: "a", q: "Tell me about yourself." },
        { id: "b", q: "Why should we hire you for this job?" },
      ],
    };
  }
  const first = g.sections[0]?.questions[0]?.q || "Tell me about yourself.";
  const second = g.sections[1]?.questions[0]?.q || g.sections[0]?.questions[1]?.q || "Why should we hire you?";
  return { role: { slug: g.slug, role: g.role, short: g.short }, questions: [{ id: "a", q: first }, { id: "b", q: second }] };
}

export const TRY_MIN_CHARS = 20;
export const TRY_MAX_CHARS = 1500;
