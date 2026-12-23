// TEMPORARY: checks the real AI calls on the private preview. Removed before release.
import { NextResponse } from "next/server";
import * as c from "@/lib/claude";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const CV = "Asha Verma. Team Leader, Example BPO, Pune (2021-present): lead 14 agents on a credit-card inbound process. Cut AHT from 410s to 355s in 6 months. CSAT up from 78% to 86%. Senior Agent, Example Services (2018-2021): KYC calls, mentored new joiners. Skills: Excel, coaching. Six Sigma Yellow Belt.";
const JD = "Team Leader, Customer Support (Banking). Lead 15 agents. Must have: 2+ years as a team leader in a contact centre; AHT, CSAT and quality scores; coaching.";
const role = { targetRole: "Team Leader, Customer Support", experienceLevel: "5-8 years" };
const answer = "I lead 14 agents. Call times were high, so I coached the bottom five daily for two weeks and AHT dropped from 410 to 355 seconds.";
const qs: c.Question[] = Array.from({ length: 6 }, (_, i) => ({ id: `q${i + 1}`, type: "experience", area: i % 2 ? "Coaching" : "Metrics", question: `Tell me about a time you improved result number ${i + 1}.`, what_good_looks_like: "A specific example with a number." }));
const answers = Object.fromEntries(qs.map((q) => [q.id, { text: answer, seconds: 60, metrics: { wpm: 140, filler_count: 3, eye_contact_pct: 62 } }]));

const steps: Record<string, () => Promise<unknown>> = {
  questions: () => c.generateQuestions({ ...role, industry: "Banking", language: "English", cvText: CV, count: 6, spoken: true }),
  security: () => c.generateQuestions({ targetRole: "Penetration Tester", experienceLevel: "3-5 years", industry: "Cyber security", language: "English", cvText: "Ravi Rao. Penetration tester, 4 years: web app and network testing, Burp Suite, OSCP. Wrote reports for bank clients.", count: 6 }),
  report: () => c.evaluateInterview({ mode: "video", ...role, questions: qs, answers, deliveryMetrics: { wpm: 140, eye_contact_pct: 62 } }),
  resume: () => c.buildResume({ cvText: CV, targetRole: role.targetRole, jobDescription: JD }),
  english: () => c.gradeSpeaking([{ id: "s1", prompt: "Describe a problem you solved at work.", text: answer }]),
  bank: () => c.draftQuestionBank({ title: role.targetRole, jdText: JD, areas: 6, perArea: 3 }),
  employer: () => c.evaluateForEmployer({ roleTitle: role.targetRole, questions: qs, answers }),
  cv: () => c.summarizeCv(CV),
  ats: () => c.atsReview({ cvText: CV, targetRole: role.targetRole, jobDescription: JD }),
  guest: () => c.scoreGuestTry({ role: "Team Leader", items: [{ id: "a", question: "Tell me about yourself.", answer }, { id: "b", question: "Why this job?", answer: "I enjoy leading a team." }] }),
  screen: () => c.screenCvAgainstJd({ cvText: CV, roleTitle: role.targetRole, jdText: JD }),
  follow: () => c.cvFollowUps({ cvText: CV, roleTitle: role.targetRole, jdText: JD, count: 2 }),
};

export async function GET(request: Request) {
  if (process.env.VERCEL_ENV !== "preview") return new NextResponse(null, { status: 404 });
  const names = (new URL(request.url).searchParams.get("steps") || "").split(",").filter((n) => steps[n]);
  const out = await Promise.all(names.map(async (name) => {
    const t = Date.now();
    try {
      return { name, ok: true, ms: Date.now() - t, out: await steps[name](), done: Date.now() - t };
    } catch (e) {
      return { name, ok: false, done: Date.now() - t, out: (e as Error).message.slice(0, 400) };
    }
  }));
  return NextResponse.json(out);
}
