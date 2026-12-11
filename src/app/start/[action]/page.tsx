import type { Metadata } from "next";
import Link from "next/link";
import { Tick } from "@/components/ui";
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
    <div className="grid items-start gap-12 pb-6 pt-4 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      <div>
        <p className="font-semibold text-muted">{a.eyebrow}: how it works</p>
        <h1 className="mt-3 text-[2.5rem] sm:text-[3.4rem]">{a.title}</h1>
        <p className="mt-5 max-w-[56ch] text-[1.1rem] text-muted">{a.intro}</p>
        <a href="#signup" className="btn-primary mt-6 !px-6 !py-3 lg:hidden">{a.cta}</a>
        {a.slug === "practice" && (
          <p className="mt-6 rounded-[14px] border border-brand/20 bg-brand/5 p-4">
            <b>Not ready to sign up?</b> <Link href="/try" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">Try 2 interview questions first</Link> and get a score in a minute, no account needed.
          </p>
        )}

        <ol className="mt-10 border-t-2 border-ink">
          {a.steps.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2.75rem_1fr] gap-4 border-b border-ink/15 py-5">
              <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-ink text-lg font-bold" style={{ fontStretch: "118%" }}>{i + 1}</span>
              <div>
                <p className="text-lg font-semibold">{s.title}</p>
                <p className="mt-1 text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <dl className="mt-10 grid gap-8 sm:grid-cols-2">
          <div>
            <dt className="text-lg font-bold"><span className="hl">Free</span></dt>
            <dd><ul className="mt-3 space-y-2">{a.free.map((x) => <li key={x} className="flex gap-2.5"><Tick />{x}</li>)}</ul></dd>
          </div>
          <div>
            <dt className="text-lg font-bold">If you want more</dt>
            <dd><ul className="mt-3 space-y-2 text-ink/85">{a.paid.map((x) => <li key={x}>{x}</li>)}</ul></dd>
          </div>
        </dl>

        <div className="mt-10 rounded-[14px] border border-line bg-surface p-6">
          <p className="text-lg font-bold">What you get</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">{a.youGet.map((x) => <li key={x} className="flex gap-2.5"><Tick />{x}</li>)}</ul>
        </div>
        <p className="mt-8 text-muted">
          {a.audience === "candidate" ? <>Hiring instead? <Link href="/start/hiring" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">See how it works for employers</Link>.</> : <>Looking for a job? <Link href="/start/practice" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">Practise interviews instead</Link>.</>}
        </p>
      </div>

      <div id="signup" className="scroll-mt-24 lg:sticky lg:top-28">
        <p className="hand mb-2 -rotate-1 text-center text-lg text-ink/75">takes under a minute</p>
        <AuthCardBox next={a.next} initialTab="signup" embedded />
      </div>
    </div>
  );
}

