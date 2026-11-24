import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ORG_MAX_QUESTIONS, ORG_MIN_QUESTIONS } from "@/lib/config";
import type { Question } from "@/lib/claude";

export type Org = {
  id: string;
  name: string;
  slug: string;
  status: "pending" | "active" | "suspended";
  plan: string;
  included_interviews: number;
  included_screens: number;
  used_interviews: number;
  used_screens: number;
  period_start: string;
};

export type OrgRole = {
  id: string;
  org_id: string;
  title: string;
  jd_text: string | null;
  questions: Question[];
  questions_locked: boolean;
  threshold: number;
  created_by: string | null;
  created_at: string;
};

export type { CvScreenRow } from "@/lib/employers-shared";

/** The signed-in user's organization (their oldest membership), read through Row Level Security. */
export async function getMyOrg() {
  const { supabase, user } = await getUser();
  if (!user) return { supabase, user: null as User | null, org: null as Org | null };
  const { data } = await supabase
    .from("org_members")
    .select("created_at, organizations(*)")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  const org = (data?.organizations ?? null) as unknown as Org | null;
  return { supabase, user, org };
}

export function inactiveOrgMessage(org: Org) {
  return org.status === "pending"
    ? "Your organization is waiting for approval. We'll let you know as soon as it's active."
    : "This organization is currently on hold. Please contact support.";
}

type Guard =
  | { ok: true; user: User; org: Org; supabase: SupabaseClient; admin: ReturnType<typeof createAdminClient>; role: OrgRole | null }
  | { ok: false; response: NextResponse };

function fail(error: string, status: number): { ok: false; response: NextResponse } {
  return { ok: false, response: NextResponse.json({ error }, { status }) };
}

/**
 * API guard: the caller must be signed in and belong to an ACTIVE organization.
 * With a roleId, the role is read through RLS (non-members get a 404) and the organization is the role's own.
 * Every write after this uses the service key, so the membership check here is the gate.
 */
export async function requireOrg(roleId?: string): Promise<Guard> {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);

  let role: OrgRole | null = null;
  let org: Org | null = null;

  if (roleId) {
    const { data } = await supabase.from("org_roles").select("*").eq("id", roleId).maybeSingle();
    if (!data) return fail("Role not found.", 404);
    role = data as OrgRole;
    const { data: o } = await supabase.from("organizations").select("*").eq("id", role.org_id).maybeSingle();
    org = (o as Org | null) ?? null;
  } else {
    org = (await getMyOrg()).org;
  }

  if (!org) return fail("Your account isn't linked to an employer organization.", 403);
  if (org.status !== "active") return fail(inactiveOrgMessage(org), 403);
  return { ok: true, user, org, supabase, admin: createAdminClient(), role };
}

/** True when a trial organization has no screens (or days) left. Paid plans keep counting as overage. */
export function screensBlocked(org: Pick<Org, "plan" | "status" | "used_screens" | "included_screens" | "period_start">) {
  if (org.status !== "active") return true;
  if (org.plan !== "trial") return false;
  const expired = Date.now() > new Date(org.period_start).getTime() + 30 * 86400000;
  return expired || org.used_screens >= org.included_screens;
}

const TYPES = ["intro", "experience", "role_specific", "situational", "behavioural", "closing"] as const;

/** Validates and normalises a question list from the browser. Returns an error message or the clean list. */
export function cleanQuestions(input: unknown): { error: string } | { questions: Question[] } {
  if (!Array.isArray(input)) return { error: "Questions are missing." };
  if (input.length < ORG_MIN_QUESTIONS || input.length > ORG_MAX_QUESTIONS) {
    return { error: `Use between ${ORG_MIN_QUESTIONS} and ${ORG_MAX_QUESTIONS} questions.` };
  }
  const questions: Question[] = [];
  for (const raw of input) {
    const q = (raw ?? {}) as Record<string, unknown>;
    const question = String(q.question ?? "").trim();
    if (question.length < 10) return { error: "Each question needs at least a short sentence." };
    if (question.length > 500) return { error: "Questions can be at most 500 characters." };
    const type = TYPES.includes(q.type as (typeof TYPES)[number]) ? (q.type as Question["type"]) : "role_specific";
    questions.push({
      id: `q${questions.length + 1}`,
      type,
      question,
      what_good_looks_like: String(q.what_good_looks_like ?? "").trim().slice(0, 800),
    });
  }
  return { questions };
}
