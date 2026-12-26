import { STUDIO } from "@/lib/seo";
import { SITE, SITE_HOST } from "@/lib/site";

export const dynamic = "force-static";

// A short summary of the public pages for AI assistants. Built from the site's address, so the links are always current.
const TEXT = `# Proveo

> Proveo (${SITE_HOST}) is an AI interview practice platform for job seekers in India. It reads a candidate's CV, asks the questions a hiring manager for that role would ask, and marks up every answer. It also has a hiring workspace for employers. Based in Navi Mumbai, Maharashtra, India.

## For job seekers

- [Try 2 questions free](${SITE}/try): no sign-up, instant score
- [AI mock interview](${SITE}/start/practice): chat, voice or video, built from the candidate's CV
- [Spoken English test](${SITE}/start/english-test): about 8 minutes, score out of 100
- [Typing test](${SITE}/start/typing-test): words per minute and accuracy, free
- [CV Studio](${SITE}/start/cv-studio): ATS score and rewrite
- [The Gussa Test](${SITE}/gussa): calm down an angry customer on a live practice call
- [Interview questions by role](${SITE}/interview-questions): free guides with sample answers
- [Prices](${SITE}/pricing)

## For employers and colleges

- [Hiring workspace](${SITE}/hire): CV ranking, tests by email and AI interviews
- [Employer prices](${SITE}/hire/pricing)
- [For colleges](${SITE}/colleges): free practice for final-year students

## About

- [About Proveo](${SITE}/about): facts, short description and logo
- [Contact](${SITE}/contact)
- [Proveo Studio](${STUDIO}): websites and web apps for small businesses, by the same team
`;

export function GET() {
  return new Response(TEXT, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
