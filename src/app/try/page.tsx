import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { TRY_ROLES, tryQuestions, TRY_MAX_CHARS, TRY_MIN_CHARS } from "@/lib/guest-try";
import { seo } from "@/lib/seo";
import TryClient from "./try-client";

export const metadata: Metadata = seo({
  title: "Try 2 interview questions free, no sign-up · Proveo",
  description: "Answer two real interview questions for your role and get an instant score with one fix for each answer. No account needed.",
  path: "/try",
});

export default async function TryPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { user } = await getUser();
  if (user) redirect("/dashboard#practice");
  const want = (await searchParams).role || "";
  const sets = Object.fromEntries(TRY_ROLES.map((r) => [r.slug, tryQuestions(r.slug).questions]));
  const initial = TRY_ROLES.some((r) => r.slug === want) ? want : "";
  return <TryClient roles={TRY_ROLES} sets={sets} initialRole={initial} min={TRY_MIN_CHARS} max={TRY_MAX_CHARS} />;
}
