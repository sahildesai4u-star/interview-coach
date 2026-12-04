import Link from "next/link";
import { ATS_FREE_PER_MONTH, MODES, PACKS, type InterviewMode, type PackId } from "@/lib/config";
import { getPrices, formatEnds } from "@/lib/pricing";
import { Price, PromoBanner } from "@/components/price";
import { BoardArt, CameraArt, CvArt, MicArt, ScreenArt, ShieldArt } from "@/components/art";
import EmployerRequestForm from "@/components/employer-request-form";
import { isOn } from "@/lib/switches";
import { serverTranscribeEnabled } from "@/lib/transcribe";
import { ScoreRing } from "@/components/ui";

/* ---------- shared pieces ---------- */

function Toggle({ employers }: { employers: boolean }) {
  const tab = (on: boolean) => `rounded-full px-5 py-2 text-sm font-semibold transition ${on ? "bg-ink text-white shadow-md" : "text-muted hover:text-ink"}`;
  return (
    <div className="mx-auto flex w-fit gap-1 rounded-full border border-line bg-white/80 p-1 shadow-sm backdrop-blur" role="tablist" aria-label="Who is this for">
      <Link href="/" role="tab" aria-selected={!employers} className={tab(!employers)}>I&apos;m job hunting</Link>
      <Link href="/?for=employers" role="tab" aria-selected={employers} className={tab(employers)}>I&apos;m hiring</Link>
    </div>
  );
}

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return <p className={`text-xs font-bold uppercase tracking-[0.16em] ${light ? "text-emerald-300" : "text-brand"}`}>{children}</p>;
}

function H2({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`font-serif text-3xl font-extrabold leading-tight sm:text-[2.6rem] ${className}`}>{children}</h2>;
}

function Gradient({ children }: { children: React.ReactNode }) {
  return <span className="bg-linear-to-r from-brand-dark via-[#6d5efc] to-[#9333ea] bg-clip-text text-transparent">{children}</span>;
}

function BrowserFrame({ children, url }: { children: React.ReactNode; url: string }) {
  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_40px_100px_-40px_rgba(49,46,129,0.45)] ring-1 ring-white">
      <div className="flex items-center gap-2 border-b border-line bg-deep/70 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-red-300" /><span className="h-2.5 w-2.5 rounded-full bg-amber-300" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
        <span className="ml-3 rounded-md bg-white px-3 py-0.5 text-[11px] text-muted ring-1 ring-line">{url}</span>
      </div>
      {children}
    </div>
  );
}

function Faq({ items }: { items: [string, string][] }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
      {items.map(([q, a]) => (
        <details key={q} className="group px-6 py-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
            {q}
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-raised text-brand transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}

function FinalCta({ title, body, cta, href }: { title: string; body: string; cta: string; href: string }) {
  return (
    <section className="relative overflow-hidden rounded-[36px] bg-linear-to-br from-[#1e1b4b] via-[#312e81] to-brand-dark px-8 py-14 text-center text-white shadow-2xl shadow-indigo-900/30 sm:px-16">
      <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-[#6d5efc]/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-10 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="relative mx-auto max-w-2xl">
        <h2 className="font-serif text-3xl font-extrabold leading-tight sm:text-5xl">{title}</h2>
        <p className="mt-4 text-white/75">{body}</p>
        <Link href={href} className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-semibold text-brand-dark shadow-lg transition hover:scale-[1.02]">{cta} →</Link>
      </div>
    </section>
  );
}

/* ---------- candidate product showcase ---------- */

function ReportShowcase() {
  const skills: [string, number][] = [["Answer structure (STAR)", 82], ["Role knowledge", 74], ["Clarity & pace", 68], ["Confidence & tone", 79]];
  return (
    <BrowserFrame url="proveo.in/results">
      <div className="grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:p-8">
        <div className="flex flex-col items-center gap-3">
          <ScoreRing value={78} size={140} label="Overall" />
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">▲ 12 since last round</span>
        </div>
        <div className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Team Leader · Video interview</p>
            <p className="mt-1 font-serif text-xl font-bold">Strong on examples. Tighten your results.</p>
          </div>
          <div className="space-y-3">
            {skills.map(([l, v]) => (
              <div key={l}>
                <div className="flex justify-between text-xs"><span className="font-medium">{l}</span><span className="font-bold">{v}</span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-linear-to-r from-brand to-[#7c3aed]" style={{ width: `${v}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p className="text-xs font-bold text-amber-900">Fix this first</p>
            <p className="mt-1 text-amber-950">&ldquo;You described what the team did. Say what <b>you</b> changed, and end with the number it moved.&rdquo;</p>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}

/* ---------- page ---------- */

export default async function Home({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const employers = (await searchParams).for === "employers";
  return (
    <div className="space-y-24 pb-6">
      <div className="pt-2"><Toggle employers={employers} /></div>
      {employers ? <EmployersHome /> : <CandidatesHome />}
    </div>
  );
}

async function CandidatesHome() {
  const prices = await getPrices();
  const fallback = serverTranscribeEnabled();
  const faq: [string, string][] = [
    ["Is it really free to start?", "Yes. The chat interview is free, and every audio or video interview shows your overall score for free. You only pay if you want the full report with answer-by-answer feedback."],
    ["What roles does it work for?", "Any role. The interviewer reads your CV and the role you're aiming for, then asks the questions a real hiring manager for that role would ask, including about your own experience."],
    ["How does the spoken English test work?", `You read sentences aloud, repeat what you hear and answer two short questions. You get a score out of 100, a band and what to work on. Your first test is free, and a retake is ₹${prices.englishTest.price}.`],
    ["Is my video recorded or stored?", fallback ? "Your video stays on your phone. If live captions fail, one answer's audio may be turned into text on our server and then discarded. We keep your words and scores, not recordings." : "No. Your audio and video never leave your device. We keep only the words of your answers and your scores."],
    ["Can I get a refund?", "If something goes wrong with a paid report, contact support and we'll make it right. See our refund policy for the details."],
  ];

  return (
    <>
      {prices.promo.active && <PromoBanner pct={prices.promo.pct} ends={formatEnds(prices.promo.endsAt)} />}

      {/* Hero */}
      <section className="relative text-center">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-[#6d5efc]/20 blur-3xl" />
        <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-brand shadow-sm backdrop-blur">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
          AI mock interviews built for jobs in India
        </p>
        <h1 className="mx-auto mt-6 max-w-4xl font-serif text-5xl font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-7xl">
          Prove you&apos;re ready <Gradient>before the real interview.</Gradient>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          An AI interviewer reads your CV, asks what real hiring managers ask for your role, and shows you exactly what to fix. Practise by chat, voice or video.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/start/practice" className="btn-primary !px-7 !py-3.5 !text-base">Start free practice</Link>
          <Link href="/start/english-test" className="btn-ghost !px-7 !py-3.5 !text-base">Test my spoken English</Link>
        </div>
        <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
          {["Free chat interview", "Overall score always free", "No card needed"].map((t) => <li key={t} className="flex items-center gap-1.5"><span className="text-emerald-600">✓</span>{t}</li>)}
        </ul>
        <div className="relative mx-auto mt-14 max-w-4xl text-left">
          <div className="absolute -left-14 -top-6 z-10 hidden -rotate-6 rounded-2xl border border-line bg-white px-4 py-3 shadow-xl md:block">
            <p className="text-[11px] font-semibold text-muted">Pace</p><p className="font-serif text-lg font-bold">142 wpm <span className="text-xs text-emerald-600">ideal</span></p>
          </div>
          <div className="absolute -right-14 -bottom-6 z-10 hidden rotate-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-xl md:block">
            <p className="text-[11px] font-semibold text-muted">Filler words</p><p className="font-serif text-lg font-bold">3 <span className="text-xs text-emerald-600">down from 11</span></p>
          </div>
          <ReportShowcase />
        </div>
      </section>

      {/* Proof strip */}
      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line shadow-sm md:grid-cols-4">
        {[
          ["3 ways", "to practise: chat, voice, video"],
          ["Every answer", "reviewed, with a better version"],
          ["8 min", "spoken English test"],
          ["₹0", "to see your overall score"],
        ].map(([n, l]) => (
          <div key={n} className="bg-white px-6 py-7 text-center">
            <p className="font-serif text-3xl font-extrabold text-brand">{n}</p>
            <p className="mt-1 text-sm text-muted">{l}</p>
          </div>
        ))}
      </section>

      {/* Bento */}
      <section className="space-y-10">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>Everything you need to get hired</Eyebrow>
          <H2 className="mt-3">One place to practise, polish and <Gradient>prove it.</Gradient></H2>
        </div>
        <div className="grid gap-4 md:grid-cols-3 md:grid-rows-2">
          <Link href="/start/practice" className="group relative overflow-hidden rounded-[28px] bg-linear-to-br from-[#1e1b4b] via-[#312e81] to-brand-dark p-8 text-white shadow-xl shadow-indigo-900/20 md:col-span-2 md:row-span-2">
            <Eyebrow light>Mock interviews</Eyebrow>
            <h3 className="mt-3 max-w-md font-serif text-3xl font-extrabold leading-tight">An interviewer that has read your CV.</h3>
            <p className="mt-3 max-w-md text-white/75">Questions about your own experience, follow-ups when your answer is vague, and a report on structure, role knowledge, pace, filler words and, on video, eye contact and posture.</p>
            <div className="mt-8 grid max-w-lg grid-cols-3 gap-3">
              {(["text", "audio", "video"] as InterviewMode[]).map((m) => (
                <div key={m} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                  <p className="text-sm font-semibold">{MODES[m].label.replace(" interview", "")}</p>
                  <p className="mt-1 font-serif text-xl font-extrabold"><Price price={prices.modes[m].price} full={MODES[m].priceInr} /></p>
                </div>
              ))}
            </div>
            <div className="absolute -bottom-8 -right-8 hidden h-56 w-80 rotate-[-6deg] overflow-hidden rounded-3xl opacity-90 lg:block"><CameraArt /></div>
          </Link>
          <Link href="/start/english-test" className="group rounded-[28px] border border-line bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className="h-24 overflow-hidden rounded-2xl"><MicArt /></div>
            <h3 className="mt-5 font-serif text-xl font-bold">Spoken English test</h3>
            <p className="mt-1 text-sm text-muted">Read, repeat and speak. Get your band and what to fix. First test free.</p>
          </Link>
          <Link href="/start/cv-studio" className="group rounded-[28px] border border-line bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className="h-24 overflow-hidden rounded-2xl"><CvArt /></div>
            <h3 className="mt-5 font-serif text-xl font-bold">CV Studio</h3>
            <p className="mt-1 text-sm text-muted">{ATS_FREE_PER_MONTH} free ATS check every month, and an ATS-friendly rewrite for ₹{prices.cvBuild.price}.</p>
          </Link>
        </div>
        <Link href="/start/typing-test" className="group flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-line bg-white px-7 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
          <span className="flex items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-2xl" aria-hidden="true">⌨️</span>
            <span>
              <span className="block font-serif text-xl font-bold">Typing speed test <span className="ml-1 rounded-full bg-emerald-50 px-2 py-0.5 align-middle font-sans text-xs font-bold text-emerald-700">Free</span></span>
              <span className="block text-sm text-muted">Words per minute and accuracy, the numbers data entry and BPO roles ask for. 1, 3 or 5 minutes.</span>
            </span>
          </span>
          <span className="text-sm font-semibold text-brand group-hover:translate-x-0.5">Take the test →</span>
        </Link>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-28 space-y-10">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>How it works</Eyebrow>
          <H2 className="mt-3">From CV to confident in three steps.</H2>
        </div>
        <ol className="relative grid gap-6 md:grid-cols-3">
          <div className="pointer-events-none absolute left-[16%] right-[16%] top-8 hidden h-px bg-linear-to-r from-transparent via-brand/40 to-transparent md:block" />
          {[
            ["Upload your CV", "Add your CV and the role you want. Takes a minute."],
            ["Take the interview", "Answer by typing, speaking or on camera, like a real round."],
            ["Fix and repeat", "Your report shows what to change. Practise again and watch the score climb."],
          ].map(([t, d], i) => (
            <li key={t} className="relative text-center">
              <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white font-serif text-2xl font-extrabold text-brand shadow-lg shadow-indigo-900/10 ring-1 ring-line">{i + 1}</span>
              <h3 className="mt-5 font-serif text-lg font-bold">{t}</h3>
              <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-28 space-y-10">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>Pricing</Eyebrow>
          <H2 className="mt-3">Pay only after you&apos;ve seen your score.</H2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {(Object.keys(MODES) as InterviewMode[]).map((key) => {
            const m = MODES[key];
            const hot = key === "video";
            return (
              <div key={key} className={`relative flex flex-col rounded-[28px] p-7 ${hot ? "bg-ink text-white shadow-2xl shadow-indigo-900/30" : "border border-line bg-white shadow-sm"}`}>
                {hot && <span className="absolute -top-3 right-6 rounded-full bg-emerald-400 px-3 py-1 text-[11px] font-bold text-emerald-950">Most realistic</span>}
                <h3 className="font-semibold">{m.label}</h3>
                <p className="mt-3 font-serif text-5xl font-extrabold"><Price price={prices.modes[key].price} full={m.priceInr} /></p>
                <p className={`mt-3 text-sm ${hot ? "text-white/70" : "text-muted"}`}>{m.blurb}</p>
                <ul className="mt-6 flex-1 space-y-2 text-sm">{m.features.map((f) => <li key={f} className="flex gap-2"><span className={hot ? "text-emerald-300" : "text-emerald-600"}>✓</span>{f}</li>)}</ul>
                <Link href="/start/practice" className={`mt-7 inline-flex justify-center rounded-full px-5 py-3 text-sm font-semibold transition ${hot ? "bg-white text-ink hover:bg-white/90" : "bg-raised text-ink hover:bg-brand hover:text-white"}`}>{key === "text" ? "Start free" : "Try it"}</Link>
              </div>
            );
          })}
        </div>
        <p className="text-center text-sm text-muted">
          Practising a lot?{" "}
          {(Object.keys(PACKS) as PackId[]).map((id, i) => <span key={id}>{i > 0 && " · "}<b className="text-ink">{PACKS[id].label} for ₹{prices.packs[id].price}</b></span>)}
          {" "}· <Link href="/pricing" className="font-semibold text-brand hover:underline">All prices</Link>
        </p>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl space-y-8">
        <div className="text-center"><Eyebrow>Questions</Eyebrow><H2 className="mt-3">Good to know</H2></div>
        <Faq items={faq} />
      </section>

      <FinalCta title="Your next interview is coming. Be the one who practised." body="Start with a free chat interview. It takes about ten minutes." cta="Start free practice" href="/start/practice" />

      <Link href="/?for=employers" className="group flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-white p-6 shadow-sm transition hover:border-brand/40">
        <p className="text-sm"><b>Hiring?</b> <span className="text-muted">Screen CVs, send tests and run fair AI interviews at scale.</span></p>
        <span className="text-sm font-semibold text-brand group-hover:translate-x-0.5">Proveo for employers →</span>
      </Link>
    </>
  );
}

function BoardShowcase() {
  const rows: [string, number, string, string][] = [
    ["Priya S", 91, "Interviewed · 84", "bg-emerald-100 text-emerald-800"],
    ["Arjun M", 86, "English: Strong", "bg-indigo-100 text-indigo-800"],
    ["Neha K", 79, "Aptitude: 16/20", "bg-violet-100 text-violet-800"],
    ["Rahul D", 64, "Missing: night shifts", "bg-amber-100 text-amber-900"],
  ];
  return (
    <BrowserFrame url="proveo.in/employers/roles/team-leader">
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Team Leader · Customer Support</p>
            <p className="font-serif text-xl font-bold">248 CVs ranked against your job description</p>
          </div>
          <div className="flex gap-1.5 text-xs font-semibold">
            {["Screening", "Board", "Tests"].map((t, i) => <span key={t} className={`rounded-full px-3 py-1.5 ${i === 0 ? "bg-ink text-white" : "bg-raised text-muted"}`}>{t}</span>)}
          </div>
        </div>
        <ul className="mt-6 divide-y divide-line rounded-2xl border border-line">
          {rows.map(([n, m, tag, tone]) => (
            <li key={n} className="flex items-center gap-4 px-4 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-raised text-sm font-bold">{n[0]}</span>
              <span className="flex-1 text-sm font-semibold">{n}</span>
              <span className={`hidden rounded-full px-2.5 py-1 text-xs font-semibold sm:inline ${tone}`}>{tag}</span>
              <span className="w-24"><span className="block h-2 overflow-hidden rounded-full bg-raised"><span className="block h-full rounded-full bg-linear-to-r from-brand to-[#7c3aed]" style={{ width: `${m}%` }} /></span></span>
              <span className="w-10 text-right font-serif font-extrabold">{m}%</span>
            </li>
          ))}
        </ul>
      </div>
    </BrowserFrame>
  );
}

async function EmployersHome() {
  const requestsOpen = await isOn("employer_requests");
  const fair: [string, string][] = [
    ["AI assists, you decide", "Nobody is rejected automatically. Every CV can be opened, including those below your threshold."],
    ["No body-language scoring", "Eye contact, posture and nerves are never part of what you see, so bad webcams and disabilities don't count against anyone."],
    ["Consent first", "Candidates see who is hiring and that AI reviews their interview, and agree before they start."],
    ["Same yardstick", "Every interview covers the same skill areas, so scores stay comparable even when the questions differ."],
  ];
  const faq: [string, string][] = [
    ["How long does setup take?", "About a minute. Start the free trial, paste a job description and upload CVs. Larger teams can ask us to set things up for them."],
    ["Do candidates need an account?", "For tests, no: they get a personal link by email. For interviews they sign in with the same email, which is free for them."],
    ["Can I try it before paying?", "Yes. Start a 14-day free trial yourself: 25 CV screens, 5 AI interviews and 10 tests, no card needed."],
    ["Is the AI making hiring decisions?", "No. It ranks, scores and summarises. Your recruiters review every candidate and make every decision."],
  ];

  return (
    <>
      <section className="relative text-center">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-[#6d5efc]/20 blur-3xl" />
        <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-brand shadow-sm">For recruiters and hiring teams</p>
        <h1 className="mx-auto mt-6 max-w-4xl font-serif text-5xl font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-7xl">
          Hire on <Gradient>proof,</Gradient> not on paper.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          Proveo ranks every CV against your job description, tests aptitude and spoken English, and runs consistent AI interviews, so your team only meets people worth meeting.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/start/hiring" className="btn-primary !px-7 !py-3.5 !text-base">Start free trial</Link>
          <Link href="/login?next=/employers" className="btn-ghost !px-7 !py-3.5 !text-base">Employer sign in</Link>
        </div>
        <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
          {["25 free CV screens", "5 free AI interviews", "Live in a minute, no card"].map((t) => <li key={t} className="flex items-center gap-1.5"><span className="text-emerald-600">✓</span>{t}</li>)}
        </ul>
        <div className="mx-auto mt-14 max-w-4xl text-left"><BoardShowcase /></div>
      </section>

      <section className="space-y-10">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>The whole funnel</Eyebrow>
          <H2 className="mt-3">From 500 CVs to a <Gradient>confident shortlist.</Gradient></H2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { id: "screening", Art: ScreenArt, t: "Screen every CV", d: "Upload 20 or 500. Each gets a match score, a one-line reason and the must-haves it's missing." },
            { id: "tests", Art: ShieldArt, t: "Aptitude, English & typing tests", d: "Send a test to anyone by email: aptitude, spoken English, or typing speed and accuracy. See scores by section." },
            { id: "interviews", Art: CameraArt, t: "AI interviews", d: "18-question bank per role, randomised per candidate, always covering the same skills." },
            { id: "invite", Art: CvArt, t: "Invite anyone directly", d: "Already know the candidate? Add their name, email and CV and send an interview link." },
            { id: "board", Art: BoardArt, t: "A board your team decides on", d: "Move people from screened to shortlisted, add notes and compare finalists side by side." },
            { id: "reports", Art: ScreenArt, t: "Shareable reports", d: "Scores per skill with the candidate's own answers, and an expiring link for managers." },
          ].map((f) => (
            <div key={f.id} id={f.id} className="scroll-mt-28 rounded-[28px] border border-line bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="h-28 overflow-hidden rounded-2xl"><f.Art /></div>
              <h3 className="mt-5 font-serif text-lg font-bold">{f.t}</h3>
              <p className="mt-1 text-sm text-muted">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="fair" className="scroll-mt-28 overflow-hidden rounded-[36px] bg-linear-to-br from-[#1e1b4b] via-[#312e81] to-brand-dark p-8 text-white shadow-2xl shadow-indigo-900/30 sm:p-12">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <Eyebrow light>Built to be fair</Eyebrow>
            <h2 className="mt-3 font-serif text-3xl font-extrabold leading-tight sm:text-4xl">AI that helps your team decide, never decides for it.</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {fair.map(([t, d]) => (
              <div key={t} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/15">
                <p className="font-semibold"><span className="text-emerald-300">✓</span> {t}</p>
                <p className="mt-1 text-sm text-white/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="request" className="scroll-mt-28 grid gap-10 rounded-[36px] border border-line bg-white p-8 shadow-[0_30px_80px_-40px_rgba(49,46,129,0.3)] sm:p-12 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <Eyebrow>Larger teams</Eyebrow>
          <h2 className="mt-3 font-serif text-3xl font-extrabold sm:text-4xl">Hiring at volume? Talk to us</h2>
          <p className="mt-3 text-muted">For 200+ hires a month, custom volumes or invoicing, tell us about your hiring and we&apos;ll set up your workspace with you. Smaller teams can <Link href="/start/hiring" className="font-semibold text-brand">start a free trial</Link> right away.</p>
          <ul className="mt-6 space-y-3 text-sm">
            {["Custom volumes and pricing", "Several HR logins", "Built for bulk hiring in India"].map((t) => (
              <li key={t} className="flex items-center gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-100 text-xs text-emerald-700">✓</span>{t}</li>
            ))}
          </ul>
        </div>
        {requestsOpen ? <EmployerRequestForm /> : <p className="card text-sm text-muted">We&apos;re not taking new employer requests right now. Please check back soon.</p>}
      </section>

      <section className="mx-auto max-w-3xl space-y-8">
        <div className="text-center"><Eyebrow>Questions</Eyebrow><H2 className="mt-3">Good to know</H2></div>
        <Faq items={faq} />
      </section>
    </>
  );
}
