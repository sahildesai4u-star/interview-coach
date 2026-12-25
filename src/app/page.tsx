import type { Metadata } from "next";
import Link from "next/link";
import { ATS_FREE_PER_MONTH, WEEK_PASS, ORG_PLANS } from "@/lib/config";
import { getPrices, formatEnds } from "@/lib/pricing";
import { PromoBanner } from "@/components/price";
import EmployerRequestForm from "@/components/employer-request-form";
import { isOn } from "@/lib/switches";
import { serverTranscribeEnabled } from "@/lib/transcribe";
import { GUIDES } from "@/lib/interview-guides";
import Ring from "@/components/gussa/ring";
import JsonLd from "@/components/json-ld";
import { SITE, ORG_ID, breadcrumbs, faqPage, graph, organization, seo, website } from "@/lib/seo";

/* ---------- shared pieces ---------- */

function Audience({ employers }: { employers: boolean }) {
  const tab = (on: boolean) => `px-1 pb-1 text-[0.95rem] font-semibold transition-colors ${on ? "border-b-[3px] border-accent text-ink" : "border-b-[3px] border-transparent text-muted hover:text-ink"}`;
  return (
    <nav className="flex gap-6" aria-label="Who is this for">
      <Link href="/" aria-current={!employers ? "page" : undefined} className={tab(!employers)}>For job seekers</Link>
      <Link href="/hire" aria-current={employers ? "page" : undefined} className={tab(employers)}>For employers</Link>
    </nav>
  );
}

function Heading({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`text-[2rem] font-bold leading-[1.05] sm:text-[2.6rem] ${className}`}>{children}</h2>;
}

function Faq({ items }: { items: [string, string][] }) {
  return (
    <div className="border-t border-ink/15">
      {items.map(([q, a]) => (
        <details key={q} className="faq group border-b border-ink/15 py-5">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-lg font-semibold">
            {q}
            <svg viewBox="0 0 20 20" className="mt-1 h-5 w-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 4v12M4 10h12" /></svg>
          </summary>
          <p className="mt-3 max-w-[68ch] text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}

/* A handwritten margin note. `d` is its delay in the page-load sequence. */
function Note({ children, d, tilt = "-2deg", tone = "ink", className = "" }: { children: React.ReactNode; d: string; tilt?: string; tone?: "ink" | "pen" | "proof"; className?: string }) {
  const color = tone === "pen" ? "text-pen" : tone === "proof" ? "text-brand" : "text-ink/80";
  return (
    <span className={`note hand block text-[1.05rem] ${color} ${className}`} style={{ ["--d" as string]: d, ["--tilt" as string]: tilt, transform: `rotate(${tilt})` }}>
      {children}
    </span>
  );
}

/* ---------- the hero artefact: an answer, marked up the way Proveo marks it ---------- */

function AnswerSheet() {
  return (
    <figure className="reveal relative">
      <div className="relative rounded-[6px] border border-ink/15 bg-surface shadow-[0_1px_0_rgba(20,33,61,0.06),0_30px_60px_-36px_rgba(20,33,61,0.45)]">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 text-sm text-muted sm:px-7">
          <span>Customer Support Executive</span>
          <span>Question 3 of 6</span>
        </div>
        <div className="grid gap-6 px-5 py-6 sm:grid-cols-[1fr_9.5rem] sm:px-7 sm:py-7">
          <div>
            <p className="text-[1.15rem] font-semibold leading-snug">Tell me about a time you calmed down an angry customer.</p>
            <p className="mt-4 text-[1.02rem] leading-[1.75] text-ink/90">
              <span className="pen-strike" style={{ ["--d" as string]: "0.5s" }}>So basically,</span> a customer called because his refund was two weeks late. I{" "}
              <span className="hl" style={{ ["--d" as string]: "0.9s" }}>listened first and said sorry for the delay</span>. Then I checked the system and found it was stuck at the bank. I raised it with my team leader and{" "}
              <span className="hl" style={{ ["--d" as string]: "1.5s" }}>called him back the same day</span>. He was happy at the end.
            </p>
          </div>
          <div className="space-y-4 border-t border-dashed border-line pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <Note d="0.75s" tone="pen" tilt="-3deg">cut the filler</Note>
            <Note d="1.2s" tone="proof" tilt="-1deg">good: empathy first</Note>
            <Note d="1.8s" tone="proof" tilt="2deg">strong: clear action</Note>
            <Note d="2.3s" tone="pen" tilt="-2deg">end with a result: how fast was it fixed?</Note>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-line bg-deep/60 px-5 py-3.5 text-sm sm:px-7">
          <span><span className="text-muted">Pace</span> <b className="font-semibold">138 wpm</b></span>
          <span><span className="text-muted">Filler words</span> <b className="font-semibold">2</b></span>
          <span><span className="text-muted">Structure</span> <b className="font-semibold">7 of 10</b></span>
        </div>
      </div>
      <div className="stamp absolute -bottom-6 -right-3 grid h-[5.5rem] w-[5.5rem] place-items-center rounded-full border-[3px] border-brand bg-surface text-center text-brand origin-bottom-right xl:-right-7" style={{ ["--d" as string]: "2.8s", transform: "rotate(-6deg)" }}>
        <span className="leading-none">
          <span className="block text-[1.9rem] font-bold" style={{ fontStretch: "118%" }}>74</span>
          <span className="block text-xs font-semibold">out of 100</span>
        </span>
      </div>
      <figcaption className="mt-4 max-w-[68%] text-sm text-muted sm:max-w-[80%]">A sample answer as Proveo marks it. Every answer in your report gets the same treatment.</figcaption>
    </figure>
  );
}

/* ---------- job seekers ---------- */

async function CandidatesHome() {
  const [prices, gussa] = await Promise.all([getPrices(), isOn("gussa_test")]);
  const fallback = serverTranscribeEnabled();
  const faq: [string, string][] = [
    ["Is it really free to start?", "Yes. The chat interview is free, and every audio or video interview shows your overall score for free. You only pay if you want the full report with answer-by-answer feedback."],
    ["What roles does it work for?", "Any role. The interviewer reads your CV and the role you're aiming for, then asks what a hiring manager for that role would ask, including about your own experience."],
    ["How does the spoken English test work?", `You read sentences aloud, repeat what you hear and answer two short questions. You get a score out of 100, a band and what to work on. Your first test is free, and a retake is ₹${prices.englishTest.price}.`],
    ["Is my video recorded or stored?", fallback ? "Your video stays on your phone. If live captions fail, one answer's audio may be turned into text on our server and then discarded. We keep your words and scores, not recordings." : "No. Your audio and video never leave your device. We keep only the words of your answers and your scores."],
    ["Can I get a refund?", "If something goes wrong with a paid report, contact support and we'll make it right. See our refund policy for the details."],
  ];
  const tools: { name: string; does: string; time: string; cost: string; href: string; action: string }[] = [
    { name: "Mock interview", does: "Six questions built from your CV and the role. Answer by chat, voice or video, then read every answer marked up.", time: "10 to 15 min", cost: `Score free. Full report ₹${prices.modes.audio.price} (voice) or ₹${prices.modes.video.price} (video)`, href: "/start/practice", action: "Practise an interview" },
    { name: "Spoken English test", does: "Read aloud, listen and repeat, and answer two questions. You get a band and the exact things to work on.", time: "8 min", cost: `First test free, then ₹${prices.englishTest.price}`, href: "/start/english-test", action: "Test my English" },
    { name: "Typing test", does: "Type a real office passage. Words per minute and accuracy, the two numbers data entry and BPO roles ask for.", time: "1, 3 or 5 min", cost: "Free", href: "/start/typing-test", action: "Test my typing" },
    { name: "CV Studio", does: "See whether your CV gets past the software that filters CVs, and get a rewrite that does.", time: "2 min", cost: `${ATS_FREE_PER_MONTH} check free a month. Rewrite ₹${prices.cvBuild.price}`, href: "/start/cv-studio", action: "Check my CV" },
  ];

  const app = {
    "@type": "WebApplication",
    name: "Proveo",
    url: SITE,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any device with a web browser",
    description: "AI mock interviews built from your CV and the job you want, with feedback on every answer.",
    featureList: tools.map((t) => t.name),
    provider: { "@id": ORG_ID },
    offers: [
      { "@type": "Offer", name: "Chat interview", price: "0", priceCurrency: "INR" },
      { "@type": "Offer", name: "Audio interview, full report", price: String(prices.modes.audio.price), priceCurrency: "INR" },
      { "@type": "Offer", name: "Video interview, full report", price: String(prices.modes.video.price), priceCurrency: "INR" },
    ],
  };

  return (
    <>
      <JsonLd data={graph(organization, website, app, faqPage(faq))} />
      {prices.promo.active && <div className="!mb-10"><PromoBanner pct={prices.promo.pct} ends={formatEnds(prices.promo.endsAt)} /></div>}

      <section className="grid items-center gap-x-14 gap-y-8 pt-4 lg:grid-cols-[1.08fr_1fr] lg:gap-16">
        <div>
          <h1 className="text-[2.9rem] sm:text-[4rem] lg:text-[4.35rem]">Rehearse the interview before it counts.</h1>
          <p className="mt-6 max-w-[34rem] text-[1.15rem] leading-relaxed text-muted">
            Proveo is an AI mock interview for job seekers in India. It reads your CV, asks what a hiring manager for your role would ask, and marks up every answer so you know exactly what to change.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/try" className="btn-primary !px-6 !py-3 !text-base">Try 2 questions free</Link>
            <Link href="/start/english-test" className="font-semibold underline decoration-accent decoration-[3px] underline-offset-[6px] hover:decoration-ink">Test my spoken English</Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem] text-muted">
            <li>Chat interviews are free</li>
            <li>Your score is always free</li>
            <li>No sign-up to try</li>
          </ul>
        </div>
        {/* The ringing phone is a strip above the headline on small screens and a full card beside it on wide ones. */}
        <div className={gussa ? "max-lg:order-first" : "lg:pl-4"}>{gussa ? <Ring where="hero" /> : <AnswerSheet />}</div>
      </section>

      {gussa && (
        <section aria-labelledby="marked" className="grid items-center gap-x-16 gap-y-12 pb-6 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <Heading><span id="marked">Every answer comes back marked</span></Heading>
            <p className="mt-4 max-w-[34rem] text-[1.1rem] leading-relaxed text-muted">What to cut, what worked and what was missing, in the margin next to your own words. Your score is always free.</p>
          </div>
          <AnswerSheet />
        </section>
      )}

      <section aria-labelledby="tools">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading><span id="tools">Four ways to get ready</span></Heading>
          <p className="max-w-sm text-muted">Use one, or all four before a big interview.</p>
        </div>
        <ul className="mt-10 border-t-2 border-ink">
          {tools.map((t) => (
            <li key={t.name} className="grid grid-cols-2 gap-x-8 gap-y-3 border-b border-ink/15 py-7 md:grid-cols-[13rem_1fr_11rem_12rem] md:items-baseline">
              <h3 className="col-span-2 text-[1.45rem] font-bold leading-tight md:col-span-1">{t.name}</h3>
              <p className="col-span-2 max-w-[48ch] text-ink/85 md:col-span-1">{t.does}</p>
              <p className="text-[0.95rem]"><span className="block text-sm text-muted">Takes</span>{t.time}</p>
              <div className="text-[0.95rem]">
                <span className="block text-sm text-muted">Costs</span>
                <span>{t.cost}</span>
                <Link href={t.href} className="mt-2 block font-semibold text-brand underline decoration-brand/30 underline-offset-4 hover:decoration-brand">{t.action}</Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="scroll-mt-24" aria-labelledby="how-h">
        <Heading><span id="how-h">How a practice round works</span></Heading>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {[
            ["Add your CV and the job", "Upload your CV and tell us the role. The questions are about you and that job, not a generic list."],
            ["Answer six questions", "Type, speak or go on camera. The interviewer asks a follow-up when an answer is vague, like a real one would."],
            ["Read your marked-up answers", "Your score is free. The full report shows what worked, what to cut and a stronger version of every answer."],
          ].map(([t, d], i) => (
            <li key={t} className="relative pl-14">
              <span className="absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full border-2 border-ink text-lg font-bold" style={{ fontStretch: "118%" }}>{i + 1}</span>
              <h3 className="text-xl font-bold">{t}</h3>
              <p className="mt-2 text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-8 rounded-[14px] bg-ink px-6 py-10 text-white sm:px-10 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div>
          <p className="hand -rotate-1 text-xl text-accent">Interview coming up this week?</p>
          <h2 className="mt-2 text-[2rem] font-bold leading-tight sm:text-[2.4rem]">The Week Pass: {WEEK_PASS.reports} full reports for ₹{WEEK_PASS.priceInr}</h2>
          <p className="mt-3 max-w-[52ch] text-white/75">Practise every day for {WEEK_PASS.days} days with voice or video, plus {WEEK_PASS.cvRewrites} CV rewrite and {WEEK_PASS.englishTests} spoken English retest. Your first single report is just ₹19.</p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <Link href="/try" className="inline-flex items-center rounded-[10px] bg-accent px-6 py-3 font-semibold text-ink transition-colors hover:bg-white">Start practising</Link>
          <Link href="/pricing" className="inline-flex items-center rounded-[10px] border border-white/30 px-6 py-3 font-semibold text-white hover:border-white">See all prices</Link>
        </div>
      </section>

      <section aria-labelledby="guides">
        <Heading><span id="guides">Questions they ask, by role</span></Heading>
        <p className="mt-3 max-w-[60ch] text-muted">Real questions for common roles in India, with what the interviewer is looking for in each answer.</p>
        <ul className="mt-8 flex flex-wrap gap-x-2 gap-y-3">
          {GUIDES.map((g) => (
            <li key={g.slug}>
              <Link href={`/interview-questions/${g.slug}`} className="inline-block rounded-full border border-ink/20 bg-surface px-4 py-2 text-[0.95rem] font-medium transition-colors hover:border-ink">{g.role}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-3xl" aria-labelledby="faq">
        <Heading className="mb-8"><span id="faq">Good to know</span></Heading>
        <Faq items={faq} />
      </section>
    </>
  );
}

/* ---------- employers ---------- */

function ShortlistSheet() {
  const rows: { name: string; match: number; note: string; tone: "proof" | "pen" | "muted" }[] = [
    { name: "Priya Shetty", match: 91, note: "Interview 84, English: Strong", tone: "proof" },
    { name: "Arjun Mehta", match: 86, note: "Typing 46 wpm, 97%", tone: "proof" },
    { name: "Neha Kulkarni", match: 79, note: "Aptitude 16 of 20", tone: "muted" },
    { name: "Rahul Dsouza", match: 64, note: "Missing: night shifts", tone: "pen" },
  ];
  return (
    <figure className="reveal relative">
      <div className="rounded-[6px] border border-ink/15 bg-surface shadow-[0_30px_60px_-36px_rgba(20,33,61,0.45)]">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 text-sm text-muted sm:px-7">
          <span>Team Leader, Customer Support</span>
          <span>248 CVs ranked</span>
        </div>
        <ol className="divide-y divide-line">
          {rows.map((r, i) => (
            <li key={r.name} className="grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-4 sm:px-7">
              <div>
                <p className="font-semibold">{i < 2 ? <span className="hl" style={{ ["--d" as string]: `${0.6 + i * 0.5}s` }}>{r.name}</span> : r.name}</p>
                <p className={`text-sm ${r.tone === "pen" ? "text-pen" : "text-muted"}`}>{r.note}</p>
              </div>
              <p className="text-right"><span className="text-2xl font-bold" style={{ fontStretch: "118%" }}>{r.match}%</span><span className="block text-xs text-muted">match</span></p>
            </li>
          ))}
        </ol>
      </div>
      <Note d="1.8s" tone="ink" tilt="-3deg" className="absolute -bottom-8 right-6 text-xl">invite these two first</Note>
    </figure>
  );
}

async function EmployersHome() {
  const requestsOpen = await isOn("employer_requests");
  const t = ORG_PLANS.trial;
  const features: { id: string; name: string; does: string }[] = [
    { id: "screen", name: "CV screening", does: "Upload a pile of CVs. Each one is scored against your job description, with the reasons and any missing must-haves, so you read the best first." },
    { id: "tests", name: "Tests by email", does: "Send an aptitude, spoken English or typing test to anyone with a personal link. No account needed. Scores come to you only." },
    { id: "interviews", name: "AI interviews", does: "Lock a question bank, invite candidates, and get comparable scores on the same skill areas for everyone." },
    { id: "board", name: "Shortlist and share", does: "Compare candidates side by side and send a clean report to the hiring manager in one link." },
  ];
  const fair: [string, string][] = [
    ["AI assists, you decide", "Nobody is rejected automatically. Every CV can be opened, including those below your threshold."],
    ["No body-language scoring", "Eye contact, posture and nerves are never part of what you see, so a bad webcam or a disability counts against no one."],
    ["Consent first", "Candidates see who is hiring and that AI reviews their interview, and agree before they start."],
    ["CVs are deleted when the posting ends", "Each job posting runs for up to 45 days. When it closes, candidates' CVs are deleted automatically."],
  ];
  const faq: [string, string][] = [
    ["How long does setup take?", "About a minute. Start the free trial, paste a job description and upload CVs. Larger teams can ask us to set things up with them."],
    ["Do candidates need an account?", "For tests, no: they get a personal link by email. For interviews they sign in with the same email, which is free for them."],
    ["Can I try it before paying?", `Yes. Start a ${t.period} free trial yourself: ${t.screens} CV screens, ${t.interviews} AI interviews and ${t.tests} tests, no card needed.`],
    ["Is the AI making hiring decisions?", "No. It ranks, scores and summarises. Your recruiters review every candidate and make every decision."],
  ];

  const service = {
    "@type": "Service",
    name: "CV screening, candidate tests and AI interviews",
    serviceType: "First-round hiring software",
    url: `${SITE}/hire`,
    provider: { "@id": ORG_ID },
    areaServed: { "@type": "Country", name: "India" },
    audience: { "@type": "BusinessAudience", audienceType: "Recruiters and hiring teams" },
  };

  return (
    <>
      <JsonLd data={graph(organization, service, breadcrumbs(["For employers", "/hire"]), faqPage(faq))} />
      <section className="grid items-center gap-14 pt-4 lg:grid-cols-[1.08fr_1fr] lg:gap-16">
        <div>
          <h1 className="text-[2.9rem] sm:text-[4rem] lg:text-[4.35rem]">Meet only the candidates worth meeting.</h1>
          <p className="mt-6 max-w-[34rem] text-[1.15rem] leading-relaxed text-muted">
            Proveo ranks every CV against your job description, tests aptitude, spoken English and typing by email, and runs consistent AI interviews. Your team spends its time on the shortlist.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/start/hiring" className="btn-primary !px-6 !py-3 !text-base">Start a free trial</Link>
            <Link href="/hire/pricing" className="font-semibold underline decoration-accent decoration-[3px] underline-offset-[6px] hover:decoration-ink">See employer pricing</Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem] text-muted">
            <li>{t.period} free</li>
            <li>No card needed</li>
            <li>Ready in a minute</li>
          </ul>
        </div>
        <div className="pb-8 lg:pl-4"><ShortlistSheet /></div>
      </section>

      <section aria-labelledby="what">
        <Heading><span id="what">One place for the whole first round</span></Heading>
        <ul className="mt-10 grid border-t-2 border-ink md:grid-cols-2">
          {features.map((f, i) => (
            <li key={f.id} id={f.id} className={`scroll-mt-24 border-b border-ink/15 py-7 md:pr-10 ${i % 2 ? "md:border-l md:pl-10" : ""}`}>
              <h3 className="text-[1.45rem] font-bold">{f.name}</h3>
              <p className="mt-2 max-w-[52ch] text-ink/85">{f.does}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="fair" className="scroll-mt-24 rounded-[14px] bg-ink px-6 py-12 text-white sm:px-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="text-[2rem] font-bold leading-tight sm:text-[2.4rem]">AI that helps your team decide, and never decides for it.</h2>
            <p className="hand mt-4 -rotate-1 text-xl text-accent">built for fair hiring in India</p>
          </div>
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {fair.map(([k, v]) => (
              <div key={k} className="border-t border-white/20 pt-4">
                <dt className="font-semibold">{k}</dt>
                <dd className="mt-1 text-white/70">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="request" className="scroll-mt-24 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <Heading>Hiring at volume? Talk to us.</Heading>
          <p className="mt-4 max-w-[48ch] text-muted">For 200 or more hires a month, custom volumes or invoicing, tell us about your hiring and we&apos;ll set up your workspace with you. Smaller teams can <Link href="/start/hiring" className="font-semibold text-brand underline underline-offset-4">start a free trial</Link> right away.</p>
        </div>
        {requestsOpen ? <EmployerRequestForm /> : <p className="card text-muted">We&apos;re not taking new employer requests right now. Please check back soon.</p>}
      </section>

      <section className="mx-auto max-w-3xl" aria-labelledby="efaq">
        <Heading className="mb-8"><span id="efaq">Good to know</span></Heading>
        <Faq items={faq} />
      </section>
    </>
  );
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ for?: string }> }): Promise<Metadata> {
  if ((await searchParams).for !== "employers")
    return seo({
      title: "Proveo: AI mock interview practice for jobs in India",
      description: "Practise job interviews with an AI interviewer that reads your CV. Your score is always free. Also a spoken English test, a typing test and a CV check.",
      path: "/",
    });
  return seo({
    title: "Screen, test and interview candidates fairly · Proveo",
    description: "Rank CVs against your job description, test aptitude, spoken English and typing by email, and run consistent AI interviews. Free trial, no card needed.",
    path: "/hire",
  });
}

export default async function Home({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const employers = (await searchParams).for === "employers";
  return (
    <div className="pb-6">
      <Audience employers={employers} />
      <div className="mt-10 space-y-28">{employers ? <EmployersHome /> : <CandidatesHome />}</div>
    </div>
  );
}
