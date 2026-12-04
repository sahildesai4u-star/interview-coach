import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { getPrices } from "@/lib/pricing";
import { startActions } from "@/lib/start-actions";
import { AuthCardBox } from "@/components/auth-card";

const SLUGS = ["practice", "english-test", "typing-test", "cv-studio", "hiring"];

async function load(slug: string) {
  const p = await getPrices();
  return startActions({ audio: p.modes.audio.price, video: p.modes.video.price, english: p.englishTest.price, cv: p.cvBuild.price, ats: p.atsCheck.price }).find((a) => a.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ action: string }> }): Promise<Metadata> {
  const { action } = await params;
  if (!SLUGS.includes(action)) return {};
  const a = await load(action);
  return { title: a ? `${a.title} · Proveo` : "Proveo", description: a?.intro };
}

export default async function StartAction({ params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (!SLUGS.includes(action)) notFound();
  const a = await load(action);
  if (!a) notFound();
  const { user } = await getUser();
  if (user) redirect(a.next);

  return (
    <div className="grid items-start gap-10 pb-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="space-y-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{a.eyebrow} · how it works</p>
          <h1 className="mt-3 font-serif text-4xl font-extrabold leading-tight sm:text-5xl">{a.title}</h1>
          <p className="mt-4 text-lg text-muted">{a.intro}</p>
          <a href="#signup" className="btn-primary mt-6 !px-6 !py-3 lg:hidden">{a.cta} ↓</a>
        </div>

        <ol className="space-y-3">
          {a.steps.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 font-serif text-lg font-extrabold text-brand">{i + 1}</span>
              <div>
                <p className="font-semibold">{s.title}</p>
                <p className="mt-0.5 text-sm text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Free</p>
            <ul className="mt-2 space-y-1.5 text-sm text-emerald-950">{a.free.map((x) => <li key={x}>✓ {x}</li>)}</ul>
          </div>
          <div className="rounded-2xl border border-line bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">If you want more</p>
            <ul className="mt-2 space-y-1.5 text-sm">{a.paid.map((x) => <li key={x}>• {x}</li>)}</ul>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-white p-5">
          <p className="font-semibold">What you get</p>
          <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">{a.youGet.map((x) => <li key={x} className="flex gap-2"><span className="text-brand">✓</span>{x}</li>)}</ul>
        </div>
        <p className="text-sm text-muted">
          {a.audience === "candidate" ? <>Hiring instead? <Link href="/start/hiring" className="font-semibold text-brand">See how it works for employers</Link>.</> : <>Looking for a job? <Link href="/start/practice" className="font-semibold text-brand">Practise interviews instead</Link>.</>}
        </p>
      </div>

      <div id="signup" className="scroll-mt-24 lg:sticky lg:top-28">
        <p className="mb-3 text-center text-sm font-semibold text-muted">{a.cta}, or sign in if you already have an account</p>
        <AuthCardBox next={a.next} initialTab="signup" embedded />
      </div>
    </div>
  );
}
