import Link from "next/link";
import { Tick } from "@/components/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GUIDES, guideBySlug, questionCount } from "@/lib/interview-guides";

export const dynamicParams = false;
export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  if (!g) return {};
  const title = `${g.role} interview questions and answers (${new Date().getFullYear()}) · Proveo`;
  const description = `${questionCount(g)} common ${g.role.toLowerCase()} interview questions with tips on what interviewers look for, a sample answer and mistakes to avoid. Practise them free with an AI interviewer.`;
  return { title, description, alternates: { canonical: `/interview-questions/${g.slug}` }, openGraph: { title, description, type: "article" } };
}

function Cta({ role, slug, dark = false }: { role: string; slug: string; dark?: boolean }) {
  const href = `/try?role=${slug}`;
  return dark ? (
    <div className="rounded-[14px] bg-ink p-7 text-white sm:p-9">
      <p className="hand -rotate-1 text-lg text-accent">practise, don&apos;t just read</p>
      <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Answer these out loud with an AI interviewer</h2>
      <p className="mt-2 text-white/75">It asks {role.toLowerCase()} questions based on your own CV, follows up when an answer is vague, and scores you. Try two of these questions now with no sign-up, then do a full interview free.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={href} className="inline-flex rounded-[10px] bg-accent px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-white">Try 2 questions free</Link>
        <Link href="/start/english-test" className="inline-flex rounded-[10px] border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white">Test my spoken English</Link>
      </div>
    </div>
  ) : (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-brand/20 bg-brand/5 p-5">
      <p className="text-sm"><b>Nervous about this interview?</b> Practise these exact questions with an AI interviewer and get a score in minutes.</p>
      <Link href={href} className="btn-primary">Try 2 questions free</Link>
    </div>
  );
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: g.sections.flatMap((s) => s.questions).map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.tip } })),
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Interview questions", item: "https://proveo.in/interview-questions" },
      { "@type": "ListItem", position: 2, name: `${g.role} interview questions`, item: `https://proveo.in/interview-questions/${g.slug}` },
    ],
  };
  let n = 0;
  return (
    <div className="mx-auto max-w-3xl space-y-10 pb-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, "\\u003c") }} />
      <nav className="text-sm text-muted"><Link href="/interview-questions" className="hover:text-ink">Interview questions</Link> / {g.short}</nav>
      <header>
        <p className="text-sm font-semibold text-muted">{questionCount(g)} questions · sample answer · common mistakes</p>
        <h1 className="mt-3 font-serif text-4xl font-extrabold leading-tight sm:text-5xl">{g.role} interview questions and answers</h1>
        <p className="mt-4 text-lg text-muted">{g.intro}</p>
      </header>

      <section className="rounded-[14px] border border-line bg-white p-6 shadow-sm">
        <h2 className="font-serif text-xl font-bold">What interviewers look for</h2>
        <ul className="mt-3 space-y-2">{g.lookingFor.map((x) => <li key={x} className="flex gap-2"><Tick />{x}</li>)}</ul>
      </section>

      <Cta role={g.role} slug={g.slug} />

      {g.sections.map((s) => (
        <section key={s.title} className="space-y-4">
          <h2 className="font-serif text-2xl font-bold">{s.title}</h2>
          <ol className="space-y-3">
            {s.questions.map((q) => {
              n += 1;
              return (
                <li key={q.q} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                  <h3 className="font-semibold"><span className="mr-2 text-brand">{n}.</span>{q.q}</h3>
                  <p className="mt-2 text-sm text-muted"><b className="text-ink">How to answer:</b> {q.tip}</p>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-bold">Sample answer</h2>
        <div className="rounded-[14px] border border-emerald-200 bg-emerald-50 p-6">
          <p className="font-semibold">&ldquo;{g.sample.q}&rdquo;</p>
          <p className="mt-3 leading-relaxed text-emerald-950">{g.sample.answer}</p>
        </div>
        <p className="text-sm text-muted">Use it as a shape, not a script. Interviewers can tell when an answer is memorised, so swap in your own example.</p>
      </section>

      <section className="rounded-[14px] border border-amber-200 bg-amber-50 p-6">
        <h2 className="font-serif text-xl font-bold">Mistakes to avoid</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-amber-950">{g.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
      </section>

      <Cta role={g.role} slug={g.slug} dark />

      <section>
        <h2 className="font-serif text-xl font-bold">More interview guides</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {GUIDES.filter((x) => x.slug !== g.slug).map((x) => <Link key={x.slug} href={`/interview-questions/${x.slug}`} className="chip !px-3 !py-1.5 hover:!bg-brand hover:!text-white">{x.short}</Link>)}
        </div>
      </section>
    </div>
  );
}
