import type { Metadata } from "next";
import Link from "next/link";
import { ContactLink } from "@/components/contact-link";
import FaqList from "@/components/faq-list";
import JsonLd from "@/components/json-ld";
import { Tick } from "@/components/ui";
import { ORG_PLANS } from "@/lib/config";
import { GUIDES } from "@/lib/interview-guides";
import { ORG_ID, SITE, breadcrumbs, faqPage, graph, seo } from "@/lib/seo";
import { SITE_HOST } from "@/lib/site";

export const metadata: Metadata = seo({
  title: "Free interview practice for college placement cells · Proveo",
  description: "Free mock interviews, a spoken English test, a typing test and interview guides your final-year students can use before campus placements.",
  path: "/colleges",
});

const GUIDES_FOR_STUDENTS = ["fresher", "hr-round", "software-developer-fresher", "data-analyst-fresher", "customer-support-executive", "sales-executive"];

export default function Colleges() {
  const t = ORG_PLANS.trial;
  const free: [string, string, string, string][] = [
    ["Two questions, no sign-up", "A student picks a role, answers two real questions and gets a score with one fix for each answer.", "/try", "Open the free try"],
    ["A full chat interview", "Six questions built from the student's own CV, with feedback on every answer. It needs a free account.", "/start/practice", "See how it works"],
    ["A spoken English test", "Eight minutes, a score out of 100 and what to work on. Each student's first test is free.", "/start/english-test", "See the English test"],
    [`${GUIDES.length} interview guides`, "Common questions by role, how to answer them, a sample answer and mistakes to avoid. No account needed.", "/interview-questions", "Browse the guides"],
  ];
  const plan: [string, string][] = [
    ["Two weeks before", "Share the free try and the fresher and HR round guides, so students know what will be asked."],
    ["One week before", "Ask each student to finish one full mock interview and one spoken English test, and note one thing to fix."],
    ["Two days before", "Run a second interview for the same role. Comparing the two scores shows whether the practice worked."],
  ];
  const faq: [string, string][] = [
    ["Does the college have to pay?", "No. Everything listed on this page is free for students, and the workspace trial needs no card. Students pay only if they choose a paid report or retest for themselves."],
    ["Can the placement team see results?", `Yes, for tests you send. The free ${t.period} workspace lets you send up to ${t.tests} aptitude, spoken English or typing tests by email and see each result. Practice that students do on their own stays private to them.`],
    ["Do students need to be 18?", "Yes. Proveo accounts are for people aged 18 and over."],
    ["Will this get our students placed?", "We can't promise that. It gives them practice answering out loud and clear feedback before the real interview."],
  ];
  return (
    <div className="space-y-20 pb-6 pt-4">
      <JsonLd
        data={graph(
          { "@type": "Service", name: "Interview practice for college placement cells", url: `${SITE}/colleges`, provider: { "@type": "Organization", "@id": ORG_ID, name: "Proveo", url: SITE }, areaServed: { "@type": "Country", name: "India" }, audience: { "@type": "EducationalAudience", educationalRole: "student" } },
          breadcrumbs(["For colleges", "/colleges"]),
          faqPage(faq),
        )}
      />
      <header>
        <p className="font-semibold text-muted">For colleges and placement cells</p>
        <h1 className="mt-3 max-w-[18ch] text-[2.6rem] sm:text-[3.8rem]">Free interview practice for your final-year students</h1>
        <p className="mt-5 max-w-[56ch] text-[1.1rem] text-muted">Most students answer their first interview questions out loud on the day it counts. Here is what they can use before campus placements, at no cost to them or to you.</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/try" className="btn-primary !px-6 !py-3 !text-base">Try it yourself in 2 questions</Link>
          <a href="#share" className="font-semibold underline decoration-accent decoration-[3px] underline-offset-[6px] hover:decoration-ink">Get text to share</a>
        </div>
      </header>

      <section aria-labelledby="free">
        <h2 id="free" className="text-[2rem] font-bold leading-tight sm:text-[2.4rem]">What students get free</h2>
        <ul className="mt-8 border-t-2 border-ink">
          {free.map(([name, does, href, cta]) => (
            <li key={href} className="grid gap-x-8 gap-y-2 border-b border-ink/15 py-6 md:grid-cols-[16rem_1fr_11rem] md:items-baseline">
              <h3 className="text-xl font-bold">{name}</h3>
              <p className="max-w-[56ch] text-ink/85">{does}</p>
              <Link href={href} className="font-semibold text-brand underline decoration-brand/30 underline-offset-4 hover:decoration-brand">{cta}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="plan">
        <h2 id="plan" className="text-[2rem] font-bold leading-tight sm:text-[2.4rem]">A simple plan before placement week</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {plan.map(([when, what], i) => (
            <li key={when} className="relative pl-14">
              <span className="absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full border-2 border-ink text-lg font-bold" style={{ fontStretch: "118%" }}>{i + 1}</span>
              <h3 className="text-xl font-bold">{when}</h3>
              <p className="mt-2 text-muted">{what}</p>
            </li>
          ))}
        </ol>
        <p className="mt-10 text-muted">
          Guides to start with:{" "}
          {GUIDES_FOR_STUDENTS.map((slug, i) => {
            const g = GUIDES.find((x) => x.slug === slug);
            return g ? <span key={slug}>{i > 0 && ", "}<Link href={`/interview-questions/${slug}`} className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">{g.short}</Link></span> : null;
          })}
          .
        </p>
      </section>

      <section className="grid gap-10 rounded-[14px] bg-ink px-6 py-10 text-white sm:px-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <h2 className="text-[1.9rem] font-bold leading-tight">Want to test a group yourself?</h2>
          <p className="mt-3 max-w-[52ch] text-white/75">Open a free workspace for {t.period} and send tests to students by email. You see each score in one place.</p>
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {[`${t.tests} aptitude, English or typing tests`, `${t.interviews} AI interviews`, `${t.screens} CV checks against a job description`, "No card needed"].map((x) => <li key={x} className="flex gap-2.5"><Tick light />{x}</li>)}
          </ul>
        </div>
        <div className="lg:text-right"><Link href="/start/hiring" className="inline-flex items-center rounded-[10px] bg-accent px-6 py-3 font-semibold text-ink transition-colors hover:bg-white">Open a free workspace</Link></div>
      </section>

      <section id="share" aria-labelledby="share-h" className="scroll-mt-24">
        <h2 id="share-h" className="text-[2rem] font-bold leading-tight sm:text-[2.4rem]">Text to share with students</h2>
        <p className="mt-3 max-w-[60ch] text-muted">Copy this into a notice, a WhatsApp group or the resources list on your placement page.</p>
        <blockquote className="mt-6 max-w-3xl rounded-[14px] border border-line bg-surface p-6 leading-relaxed">
          Practise your interview before placement week. Proveo asks real interview questions for the job you want and shows you what to fix. Try two questions free, with no sign-up: {SITE_HOST}/try. Interview questions by role: {SITE_HOST}/interview-questions
        </blockquote>
        <p className="mt-5 text-muted">Want a walkthrough for your placement team? Contact us through <ContactLink />.</p>
      </section>

      <section className="max-w-3xl" aria-labelledby="cfaq">
        <h2 id="cfaq" className="mb-8 text-[2rem] font-bold leading-tight sm:text-[2.4rem]">Good to know</h2>
        <FaqList items={faq} />
      </section>
    </div>
  );
}
