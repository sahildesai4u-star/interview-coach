import Link from "next/link";
import type { Metadata } from "next";
import { GUIDES, questionCount } from "@/lib/interview-guides";
import JsonLd from "@/components/json-ld";
import { SITE, breadcrumbs, graph, seo } from "@/lib/seo";

export const metadata: Metadata = seo({
  title: "Interview questions and answers by role · Proveo",
  description: `Common interview questions for ${GUIDES.length} jobs in India, from BPO, sales and KYC to freshers, with what interviewers look for and a sample answer for each.`,
  path: "/interview-questions",
});

export default function InterviewQuestionsIndex() {
  return (
    <div className="space-y-12 pb-6">
      <JsonLd
        data={graph(breadcrumbs(["Interview questions", "/interview-questions"]), {
          "@type": "ItemList",
          name: "Interview questions by role",
          numberOfItems: GUIDES.length,
          itemListElement: GUIDES.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: `${g.role} interview questions`, url: `${SITE}/interview-questions/${g.slug}` })),
        })}
      />
      <div className="text-center">
        <p className="text-sm font-semibold text-muted">Free interview guides</p>
        <h1 className="mx-auto mt-3 max-w-3xl font-serif text-4xl font-extrabold leading-tight sm:text-6xl">Interview questions by role</h1>
        <p className="mx-auto mt-4 max-w-xl text-muted">The questions you are most likely to be asked, what the interviewer is really looking for, and a sample answer for each role. Then practise them out loud with an AI interviewer.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((g) => (
          <Link key={g.slug} href={`/interview-questions/${g.slug}`} className="group rounded-[14px] border border-line bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md">
            <p className="text-xs font-semibold text-muted">{questionCount(g)} questions + sample answer</p>
            <h2 className="mt-2 font-serif text-xl font-bold group-hover:text-brand">{g.role} interview questions</h2>
            <p className="mt-2 line-clamp-3 text-sm text-muted">{g.intro}</p>
            <p className="mt-4 text-sm font-semibold text-brand">Read the guide</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
