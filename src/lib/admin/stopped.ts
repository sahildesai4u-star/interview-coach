import type { InterviewMode } from "@/lib/config";
export type Iv = { id: string; user_id: string; mode: InterviewMode; status: string; target_role: string | null; overall_score: number | null; paid: boolean; price_inr: number; created_at: string; questions: unknown[] | null; answers: Record<string, { text?: string }> | null; scoring_at: string | null; org_id: string | null };
/** How far an unfinished interview got, in words, and whether the admin can finish it. */
export function stopped(i: Pick<Iv, "questions" | "answers" | "scoring_at" | "created_at">) {
  const total = i.questions?.length || 0, done = Object.values(i.answers || {}).filter((a) => a.text?.trim()).length, old = Date.now() - Date.parse(i.created_at) > 3_600_000;
  if (!total) return { tone: "bad" as const, text: "Never got its questions", make: false };
  if (i.scoring_at && old) return { tone: "bad" as const, text: "Report failed", make: done > 0 };
  return { tone: "wait" as const, text: done ? `Stopped after ${done} of ${total}` : "Opened, nothing answered", make: old && done >= Math.max(1, total - 1) };
}
