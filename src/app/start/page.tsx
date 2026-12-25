import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { seo } from "@/lib/seo";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = seo({
  title: "Get started: practise, test or hire · Proveo",
  description: "Pick what you need: a mock interview, a spoken English test, a typing test, a CV check, or a hiring workspace. See how each one works before you sign up.",
  path: "/start",
});

const CANDIDATE = [
  { href: "/start/practice", t: "Practise an interview", d: "An AI mock interview for your role. Your score is free." },
  { href: "/start/english-test", t: "Test my spoken English", d: "8 minutes. Your first test is free." },
  { href: "/start/typing-test", t: "Test my typing speed", d: "Free. Words per minute and accuracy." },
  { href: "/start/cv-studio", t: "Check my CV", d: "A free ATS check every month." },
];

export default async function GetStarted() {
  const { supabase, user } = await getUser();
  if (user) {
    const { count } = await supabase.from("org_members").select("id", { count: "exact", head: true });
    redirect((count || 0) > 0 ? "/employers" : "/dashboard");
  }
  return (
    <div className="mx-auto max-w-5xl pb-6 pt-6">
      <h1 className="text-[2.6rem] sm:text-[3.6rem]">What brings you to Proveo?</h1>
      <p className="mt-4 max-w-[52ch] text-[1.1rem] text-muted">Pick one. We&apos;ll show you how it works before you sign up.</p>
      <div className="mt-12 grid gap-10 md:grid-cols-[1.25fr_1fr]">
        <section aria-labelledby="seek">
          <h2 id="seek" className="text-2xl font-bold">I&apos;m looking for a job</h2>
          <ul className="mt-5 border-t-2 border-ink">
            {CANDIDATE.map((c) => (
              <li key={c.href} className="border-b border-ink/15">
                <Link href={c.href} className="group flex items-baseline justify-between gap-6 py-5">
                  <span>
                    <span className="text-xl font-semibold"><span className="group-hover:hl">{c.t}</span></span>
                    <span className="mt-1 block text-muted">{c.d}</span>
                  </span>
                  <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 translate-y-1 transition-transform group-hover:translate-x-1" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="hire" className="flex flex-col rounded-[14px] bg-ink p-7 text-white">
          <h2 id="hire" className="text-2xl font-bold">I&apos;m hiring</h2>
          <p className="mt-3 flex-1 text-white/75">Rank CVs against your job description, send aptitude, spoken English and typing tests by email, and run consistent AI interviews.</p>
          <p className="hand mt-6 -rotate-1 text-lg text-accent">14 days free, no card</p>
          <Link href="/start/hiring" className="mt-3 inline-flex w-fit items-center rounded-[10px] bg-accent px-5 py-3 font-semibold text-ink transition-colors hover:bg-white">See how it works for employers</Link>
        </section>
      </div>
      <p className="mt-12 text-muted">Already have an account? <Link href="/login" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">Sign in</Link></p>
    </div>
  );
}
