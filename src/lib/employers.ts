import "server-only";
import { trialEndsAt } from "@/lib/orgs";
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
  included_tests: number;
  used_tests: number;
  billing_cycle: string;
  self_serve: boolean;
  period_start: string;
  period_end: string | null;
  cancel_at: string | null;
  autopay: boolean;
  autopay_ref: string | null;
  pending_plan: string | null;
  pending_effective: string | null;
  payment_status: string;
  last_paid_at: string | null;
  overage_due_inr: number;
};

export type OrgRole = {
  id: string;
  org_id: string;
  title: string;
  jd_text: string | null;
  questions: Question[];
  questions_locked: boolean;
  threshold: number;
  question_mode: "random" | "fixed";
  interview_mode: "video" | "audio";
  areas: string[];
  created_by: string | null;
  created_at: string;
  ends_at: string;
  closed_at: string | null;
  cvs_deleted_at: string | null;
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
  let org = (data?.organizations ?? null) as unknown as Org | null;
  if (!org && user.email) org = await claimPendingMembership(user.id, user.email);
  return { supabase, user, org };
}

/** A user who was added to an organization by email before signing up joins it on first visit. */
async function claimPendingMembership(userId: string, email: string): Promise<Org | null> {
  const admin = createAdminClient();
  const { data: pending } = await admin.from("org_pending_members").select("id, org_id, role").eq("email", email.toLowerCase()).limit(1).maybeSingle();
  if (!pending) return null;
  const { data: prof } = await admin.from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  if (prof?.is_admin) return null; // admins use the admin view, not employer membership
  await admin.from("org_members").upsert({ org_id: pending.org_id, user_id: userId, role: pending.role }, { onConflict: "org_id,user_id" });
  await admin.from("org_pending_members").delete().eq("id", pending.id);
  const { data: org } = await admin.from("organizations").select("*").eq("id", pending.org_id).single();
  return (org as Org) || null;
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
 * API guard: the caller must be signed in and belong to the organization.
 * With a roleId, the role is read through RLS (non-members get a 404) and the organization is the role's own.
 * Every write after this uses the service key, so the membership check here is the gate.
 * By default the organization must be ACTIVE; allowInactive lets recruiters keep notes on a paused workspace.
 */
export async function requireOrg(roleId?: string, opts: { allowInactive?: boolean } = {}): Promise<Guard> {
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
  if (org.status !== "active" && !opts.allowInactive) return fail(inactiveOrgMessage(org), 403);
  return { ok: true, user, org, supabase, admin: createAdminClient(), role };
}

/** Like requireOrg, but only the workspace owner may continue (billing, plan changes, team). */
export async function requireOwner(): Promise<Guard> {
  const g = await requireOrg(undefined, { allowInactive: true });
  if (!g.ok) return g;
  const { data } = await g.admin.from("org_members").select("role").eq("org_id", g.org.id).eq("user_id", g.user.id).maybeSingle();
  if (data?.role !== "owner") return fail("Only the workspace owner can do that.", 403);
  return g;
}

/** True when a trial organization has no screens (or days) left. Paid plans keep counting as overage. */
export function screensBlocked(org: Pick<Org, "plan" | "status" | "used_screens" | "included_screens" | "period_start"> & { period_end?: string | null }) {
  if (org.status !== "active") return true;
  if (org.plan === "tests") return true; // the Tests plan has no CV screening
  if (org.plan === "payg") return org.used_screens >= org.included_screens;
  if (org.plan !== "trial") return false;
  const expired = Date.now() > trialEndsAt(org).getTime();
  return expired || org.used_screens >= org.included_screens;
}

const TYPES = ["intro", "experience", "role_specific", "situational", "behavioural", "closing"] as const;

/** Validates and normalises a question list from the browser. Returns an error message or the clean list. */
export function cleanQuestions(input: unknown): { error: string } | { questions: Question[]; areas: string[] } {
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
    const area = String(q.area ?? "").trim().slice(0, 60) || "General";
    questions.push({
      id: `q${questions.length + 1}`,
      type,
      area,
      question,
      what_good_looks_like: String(q.what_good_looks_like ?? "").trim().slice(0, 800),
    });
  }
  const areas = [...new Set(questions.map((q) => q.area as string))];
  if (areas.length > 10) return { error: "Use at most 10 skill areas." };
  return { questions, areas };
}

/** Remaining interviews a trial can still start, counting invites that haven't been used yet. Paid plans: unlimited (overage). */
export async function interviewsLeftForInvites(admin: ReturnType<typeof createAdminClient>, org: Org) {
  if (org.plan === "tests") return 0; // the Tests plan has no AI interviews
  if (org.plan !== "trial" && org.plan !== "payg") return Infinity;
  if (org.plan === "trial" && Date.now() > trialEndsAt(org).getTime()) return 0;
  const { data: roles } = await admin.from("org_roles").select("id").eq("org_id", org.id);
  const { count } = await admin
    .from("candidate_invites")
    .select("id", { count: "exact", head: true })
    .in("org_role_id", (roles || []).map((r) => r.id))
    .is("interview_id", null)
    .gt("expires_at", new Date().toISOString());
  return Math.max(0, org.included_interviews - org.used_interviews - (count || 0));
}
