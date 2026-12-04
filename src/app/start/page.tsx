import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Get started · Proveo" };

const CANDIDATE = [
  { href: "/start/practice", icon: "🎤", t: "Practise an interview", d: "AI mock interview for your role, score free" },
  { href: "/start/english-test", icon: "🗣️", t: "Test my spoken English", d: "8 minutes, first test free" },
  { href: "/start/typing-test", icon: "⌨️", t: "Test my typing speed", d: "Free, words per minute and accuracy" },
  { href: "/start/cv-studio", icon: "📄", t: "Check my CV", d: "Free ATS check every month" },
];

export default async function GetStarted() {
  const { supabase, user } = await getUser();
  if (user) {
    const { count } = await supabase.from("org_members").select("id", { count: "exact", head: true });
    redirect((count || 0) > 0 ? "/employers" : "/dashboard");
  }
  return (
    <div className="mx-auto max-w-4xl space-y-10 pb-6 pt-4">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Get started</p>
        <h1 className="mt-3 font-serif text-4xl font-extrabold sm:text-5xl">What brings you to Proveo?</h1>
        <p className="mt-3 text-muted">Pick one and we&apos;ll show you how it works before you sign up.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-[28px] border border-line bg-white p-7 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">I&apos;m job hunting</p>
          <h2 className="mt-2 font-serif text-2xl font-bold">Get interview-ready</h2>
          <div className="mt-5 space-y-2">
            {CANDIDATE.map((c) => (
              <Link key={c.href} href={c.href} className="group flex items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-brand/40 hover:bg-raised/50">
                <span className="text-2xl">{c.icon}</span>
                <span className="flex-1"><span className="block font-semibold">{c.t}</span><span className="block text-sm text-muted">{c.d}</span></span>
                <span className="text-brand transition group-hover:translate-x-0.5">→</span>
              </Link>
            ))}
          </div>
        </div>
        <Link href="/start/hiring" className="group flex flex-col rounded-[28px] bg-linear-to-br from-[#1e1b4b] via-[#312e81] to-brand-dark p-7 text-white shadow-xl shadow-indigo-900/20 transition hover:brightness-110">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">I&apos;m hiring</p>
          <h2 className="mt-2 font-serif text-2xl font-bold">Screen and interview candidates</h2>
          <p className="mt-3 flex-1 text-white/75">Rank CVs against your job description, send aptitude and spoken English tests by email, and run consistent AI interviews. Free 14-day trial, no card.</p>
          <span className="mt-6 inline-flex w-fit rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-dark">See how it works →</span>
        </Link>
      </div>
      <p className="text-center text-sm text-muted">Already have an account? <Link href="/login" className="font-semibold text-brand">Sign in</Link></p>
    </div>
  );
}
