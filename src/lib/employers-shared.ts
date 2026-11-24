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
