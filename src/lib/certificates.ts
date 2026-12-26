import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { englishBand } from "@/lib/assessments/english-content";

export type CertSnapshot = {
  name: string;
  role: string;
  english: { score: number; band: string; date: string } | null;
  interview: { score: number; mode: string; role: string; date: string } | null;
  interviews: number;
  issued: string;
};

/** Builds a fresh snapshot of a candidate's best results. Returns null when there's nothing to certify yet. */
export async function buildSnapshot(userId: string): Promise<CertSnapshot | null> {
  const admin = createAdminClient();
  const [{ data: p }, { data: eng }, { data: ivs }] = await Promise.all([
    admin.from("profiles").select("full_name, identity_name, target_role").eq("id", userId).single(),
    admin.from("assessments").select("score, completed_at").eq("user_id", userId).eq("source", "self").eq("kind", "english").eq("status", "completed").not("score", "is", null).order("score", { ascending: false }).limit(1),
    admin.from("interviews").select("overall_score, mode, target_role, created_at").eq("user_id", userId).is("org_id", null).eq("status", "completed").not("overall_score", "is", null).order("overall_score", { ascending: false }),
  ]);
  const e = eng?.[0];
  const best = ivs?.[0];
  if (!e && !best) return null;
  return {
    name: p?.identity_name || p?.full_name || "Proveo candidate",
    role: p?.target_role || "",
    english: e ? { score: e.score as number, band: englishBand(e.score as number), date: e.completed_at as string } : null,
    interview: best ? { score: best.overall_score as number, mode: best.mode as string, role: best.target_role as string, date: best.created_at as string } : null,
    interviews: ivs?.length || 0,
    issued: new Date().toISOString(),
  };
}
