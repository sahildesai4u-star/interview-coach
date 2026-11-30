import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { ORG_PLANS } from "@/lib/config";
import { PageHeader } from "@/components/ui";
import TrialForm from "./trial-form";

export const metadata: Metadata = { title: "Start your free trial · Proveo" };

export default async function StartTrial() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/employers/start&signup=1");
  const { count } = await supabase.from("org_members").select("id", { count: "exact", head: true });
  if ((count || 0) > 0) redirect("/employers");
  const t = ORG_PLANS.trial;
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHeader eyebrow="For employers" title="Start your free trial" sub="Your workspace is ready the moment you click start. No card, no call." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="rounded-[28px] bg-linear-to-br from-[#1e1b4b] via-[#312e81] to-brand-dark p-7 text-white shadow-xl shadow-indigo-900/20">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">{t.period} free</p>
          <ul className="mt-4 space-y-3">
            {[`${t.screens} CV screens ranked against your job description`, `${t.interviews} AI interviews with a full report each`, `${t.tests} aptitude or spoken English tests`, "A hiring board and shareable reports"].map((x) => (
              <li key={x} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-400 text-xs font-bold text-emerald-950">✓</span>{x}</li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-white/70">When you&apos;re ready, pick a plan in Plan &amp; usage. Nothing is charged automatically.</p>
        </div>
        <TrialForm />
      </div>
    </div>
  );
}
