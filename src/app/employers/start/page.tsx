import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { ORG_PLANS } from "@/lib/config";
import { PageHeader, Tick } from "@/components/ui";
import TrialForm from "./trial-form";

export const metadata: Metadata = { title: "Start your free trial · Proveo" };

export default async function StartTrial() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/start/hiring");
  const { count } = await supabase.from("org_members").select("id", { count: "exact", head: true });
  if ((count || 0) > 0) redirect("/employers");
  const t = ORG_PLANS.trial;
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHeader eyebrow="For employers" title="Start your free trial" sub="Your workspace is ready the moment you click start. No card, no call." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="rounded-[14px] bg-ink p-7 text-white">
          <p className="hand -rotate-1 text-xl text-accent">{t.period} free, no card</p>
          <ul className="mt-4 space-y-3">
            {[`${t.screens} CV screens ranked against your job description`, `${t.interviews} AI interviews with a full report each`, `${t.tests} aptitude or spoken English tests`, "A hiring board and shareable reports"].map((x) => (
              <li key={x} className="flex gap-3"><Tick light />{x}</li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-white/70">When you&apos;re ready, pick a plan in Plan &amp; usage. Nothing is charged automatically.</p>
        </div>
        <TrialForm />
      </div>
    </div>
  );
}
