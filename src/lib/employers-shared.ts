// Types and helpers that are safe to import from browser components (no server-only code here).

export type CvScreenRow = {
  id: string;
  org_role_id: string;
  candidate_name: string | null;
  candidate_email: string | null;
  storage_path: string | null;
  match_pct: number | null;
  summary: string | null;
  missing_must_haves: string[];
  status: "screened" | "invited" | "started" | "completed";
  created_at: string;
};

/** Name to show for a CV row when the CV had no readable name. */
export function screenLabel(s: Pick<CvScreenRow, "candidate_name" | "storage_path">) {
  if (s.candidate_name) return s.candidate_name;
  const file = s.storage_path?.split("/").pop()?.replace(/^[0-9a-f-]{36}-/i, "");
  return file || "Unnamed candidate";
}

export type Decision = "shortlisted" | "hired" | "not_progressing";

export type BoardScreen = CvScreenRow & { decision: Decision | null; rating: number | null; notes: string | null };

/** What the recruiter sees for a sponsored interview. Built from answer text only: no body-language fields exist here. */
export type EmployerReportFull = {
  overall_score: number;
  summary: string;
  answer_quality: number;
  role_knowledge: number;
  communication: number;
  areas: { name: string; score: number; comment: string }[];
  strengths: string[];
  concerns: string[];
  per_question: { id: string; score: number; note: string }[];
  transcript: { id: string; area: string | null; question: string; answer: string }[];
  integrity: { mode: string; answered: number; total: number; tab_switches: number; typed_answers: number };
};

/** Board column for a candidate: the recruiter's decision wins, otherwise their progress. */
export function boardColumn(s: Pick<BoardScreen, "status" | "decision">) {
  if (s.decision) return s.decision;
  if (s.status === "completed") return "interviewed";
  if (s.status === "invited" || s.status === "started") return "invited";
  return "screened";
}

export const COLUMNS = [
  { id: "screened", label: "Screened" },
  { id: "invited", label: "Invited" },
  { id: "interviewed", label: "Interviewed" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "hired", label: "Hired" },
  { id: "not_progressing", label: "Not progressing" },
] as const;

export const DECISION_LABEL: Record<Decision, string> = { shortlisted: "Shortlisted", hired: "Hired", not_progressing: "Not progressing" };

/**
 * Safeguard 3, enforced in code: whatever a stored report contains, only these fields are ever sent to a
 * recruiter or a share link. Anything else (including any delivery or body-language metric) is dropped.
 */
export function recruiterSafeReport(raw: unknown): EmployerReportFull | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0);
  const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 6) : []) as string[];
  const integ = (r.integrity || {}) as Record<string, unknown>;
  return {
    overall_score: num(r.overall_score),
    summary: typeof r.summary === "string" ? r.summary : "",
    answer_quality: num(r.answer_quality),
    role_knowledge: num(r.role_knowledge),
    communication: num(r.communication),
    areas: (Array.isArray(r.areas) ? r.areas : []).map((a: Record<string, unknown>) => ({ name: String(a.name ?? ""), score: num(a.score), comment: String(a.comment ?? "") })),
    strengths: strs(r.strengths),
    concerns: strs(r.concerns),
    per_question: (Array.isArray(r.per_question) ? r.per_question : []).map((p: Record<string, unknown>) => ({ id: String(p.id ?? ""), score: num(p.score), note: String(p.note ?? "") })),
    transcript: (Array.isArray(r.transcript) ? r.transcript : []).map((t: Record<string, unknown>) => ({
      id: String(t.id ?? ""), area: t.area ? String(t.area) : null, question: String(t.question ?? ""), answer: String(t.answer ?? ""),
    })),
    integrity: {
      mode: String(integ.mode ?? ""),
      answered: Number(integ.answered) || 0,
      total: Number(integ.total) || 0,
      tab_switches: Number(integ.tab_switches) || 0,
      typed_answers: Number(integ.typed_answers) || 0,
    },
  };
}
