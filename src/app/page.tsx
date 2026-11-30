import Link from "next/link";
import { MODES, PACKS, type InterviewMode, type PackId } from "@/lib/config";
import { getPrices, formatEnds } from "@/lib/pricing";
import { Price, PromoBanner } from "@/components/price";
import { BoardArt, CameraArt, ChatArt, CvArt, MicArt, ReportArt, ScreenArt, ShieldArt } from "@/components/art";
import EmployerRequestForm from "@/components/employer-request-form";
import { isOn } from "@/lib/switches";
import { serverTranscribeEnabled } from "@/lib/transcribe";
import { ATS_FREE_PER_MONTH } from "@/lib/config";

function Toggle({ employers }: { employers: boolean }) {
  const tab = (on: boolean) => `rounded-full px-5 py-2 text-sm font-semibold transition ${on ? "bg-ink text-deep" : "text-muted hover:text-ink"}`;
  return (
    <div className="mx-auto flex w-fit gap-1 rounded-full border border-line bg-deep p-1" role="tablist" aria-label="Who is this for">
      <Link href="/" role="tab" aria-selected={!employers} className={tab(!employers)}>For Candidates</Link>
      <Link href="/?for=employers" role="tab" aria-selected={employers} className={tab(employers)}>For Employers</Link>
    </div>
  );
}

function Hero({ eyebrow, title, accent, body, children, visual }: { eyebrow: string; title: string; accent: string; body: string; children: React.ReactNode; visual: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-[36px] border border-white/80 bg-white/75 shadow-[0_30px_80px_-40px_rgba(49,46,129,0.35)] ring-1 ring-line/70 backdrop-blur">
      <div className="pointer-events-none absolute -right-24 -top-32 h-[30rem] w-[30rem] rounded-full bg-[#6d5efc]/25 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#4f46e510_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="pointer-events-none absolute -bottom-40 left-10 h-80 w-80 rounded-full bg-emerald-300/20 blur-3xl" />
      <div className="relative grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-brand/20 bg-brand/8 px-3 py-1 text-xs font-semibold text-brand"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{eyebrow}</p>
          <h1 className="font-serif text-4xl font-extrabold leading-[1.05] sm:text-[3.4rem]">
            {title} <span className="bg-linear-to-r from-brand-dark via-[#6d5efc] to-[#7c3aed] bg-clip-text text-transparent">{accent}</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted">{body}</p>
          <div className="mt-8 flex flex-wrap gap-3">{children}</div>
        </div>
        <div>{visual}</div>
      </div>
    </section>
  );
}

function Tile({ href, title, sub, Art, tag }: { href: string; title: string; sub: string; Art: (p: { className?: string }) => React.ReactNode; tag?: React.ReactNode }) {
  return (
    <Link href={href} className="group overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_10px_28px_-16px_rgba(15,19,48,0.18)] transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-[0_20px_40px_-18px_rgba(79,70,229,0.35)]">
      <div className="aspect-[3/2] p-3 transition duration-300 group-hover:scale-[1.03]"><Art /></div>
      <div className="flex items-end justify-between gap-2 px-5 pb-5">
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-muted">{sub}</p>
        </div>
        {tag}
      </div>
    </Link>
  );
}

function InterviewMock() {
  return (
    <div className="mx-auto max-w-sm rotate-1 rounded-3xl border border-line bg-surface p-5 shadow-2xl shadow-indigo-950/15">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Video interview · Team Leader</span>
        <span>Q 3 of 6</span>
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-line"><div className="h-full w-1/2 rounded-full bg-brand" /></div>
      <div className="mt-4 aspect-[4/3] overflow-hidden rounded-2xl"><CameraArt /></div>
      <p className="mt-4 font-serif text-lg leading-snug">&ldquo;Tell me about a time your team missed its AHT target. What did you change?&rdquo;</p>
      <div className="mt-4 flex items-center gap-2">
        <span className="chip !bg-red-50 !text-red-700">● REC 1:12</span>
        <span className="chip">Pace 142 wpm</span>
        <span className="chip !bg-emerald-50 !text-emerald-700">Good eye contact</span>
      </div>
    </div>
  );
}

function BoardMock() {
  const cols: [string, string[], string][] = [
    ["Screened", ["Priya S · 91%", "Arjun M · 84%", "Neha K · 77%"], "bg-white shadow-sm"],
    ["Interviewed", ["Rahul D · 82", "Fatima A · 79"], "bg-white shadow-sm"],
    ["Shortlisted", ["Kavya R · 88"], "bg-emerald-100 text-emerald-800"],
  ];
  return (
    <div className="mx-auto grid max-w-md -rotate-1 grid-cols-3 gap-2 rounded-3xl border border-line bg-surface p-4 shadow-2xl shadow-indigo-950/15">
      {cols.map(([name, cards, tint]) => (
        <div key={name} className="rounded-2xl bg-deep p-2">
          <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">{name}</p>
          <div className="space-y-2">
            {cards.map((c) => (
              <div key={c} className={`rounded-xl ${tint} px-2 py-2 text-[11px] font-medium`}>{c}</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const employers = (await searchParams).for === "employers";
  return (
    <div className="space-y-16">
      <Toggle employers={employers} />
      {employers ? <EmployersHome /> : <CandidatesHome />}
    </div>
  );
}

async function CandidatesHome() {
  const prices = await getPrices();
  const fallback = serverTranscribeEnabled();
  const steps = [
    { t: "Upload your CV", d: "Add your latest CV and the role you're aiming for." },
    { t: "Take the interview", d: "An AI interviewer asks the questions real hiring managers ask for your role." },
    { t: "Get your report", d: "Scores, what to fix, and better sample answers for every question." },
  ];
  const covers = ["Answer quality and structure (STAR)", "Role knowledge", "Pace, pauses and filler words", "Tone and confidence", "Eye contact and posture", "A 7-day prep plan"];

  return (
    <>
      {prices.promo.active && <PromoBanner pct={prices.promo.pct} ends={formatEnds(prices.promo.endsAt)} />}
      <Hero
        eyebrow="AI mock interviews for your exact role"
        title="Walk into your next interview"
        accent="already prepared."
        body="Practise with an AI interviewer that reads your CV, asks what real hiring managers ask, and tells you exactly what to improve."
        visual={<InterviewMock />}
      >
        <Link href="/login" className="btn-primary !px-6 !py-3">Start free practice</Link>
        <a href="#pricing" className="btn-ghost !px-6 !py-3">See pricing</a>
      </Hero>

      <section>
        <h2 className="mb-5 font-serif text-2xl font-semibold">Choose how you practise</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Tile href="/login" title="Chat interview" sub="Type your answers" Art={ChatArt} tag={<span className="chip">Free</span>} />
          <Tile href="/login" title="Audio interview" sub="Like a phone round" Art={MicArt} tag={<span className="chip"><Price price={prices.modes.audio.price} full={MODES.audio.priceInr} /></span>} />
          <Tile href="/login" title="Video interview" sub="Full mock panel" Art={CameraArt} tag={<span className="chip !bg-brand-dark !text-white"><Price price={prices.modes.video.price} full={MODES.video.priceInr} /></span>} />
          <Tile href="/login?next=/cv" title="CV Studio" sub="Beat the ATS filter" Art={CvArt} tag={<span className="chip">ATS score free</span>} />
        </div>
      </section>

      <Link href="/login?next=/tests" className="group grid items-center gap-6 rounded-[32px] border border-line bg-surface p-6 transition hover:border-brand/40 sm:grid-cols-[160px_1fr_auto] sm:p-8">
        <div className="mx-auto aspect-[3/2] w-40"><MicArt /></div>
        <div>
          <p className="text-sm text-brand">New · Spoken English test</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold">How good is your spoken English? Find out in 8 minutes.</h2>
          <p className="mt-1 text-sm text-muted">Read aloud, repeat what you hear and answer two short questions. Get a score out of 100 and feedback. Your first test is free, and a retake is ₹{prices.englishTest.price}.</p>
        </div>
        <span className="btn-primary group-hover:opacity-90">Take the free test</span>
      </Link>

      <section id="how" className="grid gap-4 sm:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.t} className="card">
            <p className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 font-serif text-lg font-extrabold text-brand">{i + 1}</p>
            <h3 className="mt-2 font-semibold">{s.t}</h3>
            <p className="mt-1 text-sm text-muted">{s.d}</p>
          </div>
        ))}
      </section>

      <section className="grid items-center gap-8 rounded-[32px] border border-line bg-surface p-8 sm:p-10 lg:grid-cols-2">
        <div>
          <h2 className="font-serif text-3xl font-semibold">A report that tells you what to fix</h2>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {covers.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm"><span className="text-emerald-600">✓</span> {f}</li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-muted">{fallback ? "🔒 Your video stays on your phone. If live captions fail, one answer's audio may be turned into text and then discarded. Only your words and scores are saved." : "🔒 Your audio and video never leave your phone. Only your words and scores are saved."}</p>
        </div>
        <div className="mx-auto w-full max-w-md"><ReportArt /></div>
      </section>

      <section id="pricing" className="space-y-5">
        <h2 className="text-center font-serif text-3xl font-semibold">Simple pricing. Pay only after your interview.</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {(Object.keys(MODES) as InterviewMode[]).map((key) => {
            const m = MODES[key];
            return (
              <div key={key} className={`card ${key === "video" ? "border-brand/60 ring-1 ring-brand/40" : ""}`}>
                <h3 className="font-semibold">{m.label}</h3>
                <p className="mt-2 font-serif text-4xl font-semibold"><Price price={prices.modes[key].price} full={m.priceInr} /></p>
                <p className="mt-2 text-sm text-muted">{m.blurb}</p>
                <ul className="mt-4 space-y-1 text-sm">{m.features.map((f) => <li key={f}><span className="text-emerald-600">✓</span> {f}</li>)}</ul>
              </div>
            );
          })}
        </div>
        <p className="text-center text-sm text-muted">
          See your overall score free. CV Studio gives you {ATS_FREE_PER_MONTH} free ATS check a month (₹{prices.atsCheck.price} for each extra). Practising a lot?{" "}
          {(Object.keys(PACKS) as PackId[]).map((id, i) => (
            <span key={id}>{i > 0 && " · "}<b className="text-ink">{PACKS[id].label} for ₹{prices.packs[id].price}</b></span>
          ))}
        </p>
      </section>

      <Link href="/?for=employers" className="group relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[32px] bg-linear-to-br from-[#1e1b4b] via-[#312e81] to-brand-dark p-8 text-white shadow-xl shadow-indigo-900/20 transition hover:brightness-110 sm:p-10">
        <div>
          <p className="text-sm font-semibold text-emerald-300">For employers</p>
          <p className="mt-1 font-serif text-2xl font-bold text-white">Hiring in bulk? Screen and interview candidates fairly, in minutes.</p>
        </div>
        <span className="inline-flex items-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-dark">See how it works →</span>
      </Link>
    </>
  );
}

async function EmployersHome() {
  const requestsOpen = await isOn("employer_requests");
  const features = [
    { id: "screening", Art: ScreenArt, t: "Screen every CV in minutes", d: "Upload 20, 50 or 500 CVs. Each is matched to your job description with a one-line reason and the must-haves it's missing." },
    { id: "interviews", Art: CameraArt, t: "AI interviews that are hard to game", d: "Each role gets a bank of 18 questions across 6 skill areas. Every candidate gets a different mix that still covers every area, plus questions about their own CV." },
    { id: "tests", Art: ShieldArt, t: "Aptitude and spoken English tests", d: "Send a short aptitude test or a spoken English test to any candidate by email. Each gets a personal link, and you see scores per section." },
    { id: "invite", Art: CvArt, t: "Invite anyone by email", d: "Already have a candidate? Type their name and email, add their CV and choose audio or video. No screening step, and the candidate pays nothing." },
    { id: "board", Art: BoardArt, t: "A hiring board your team decides on", d: "Move candidates from screened to interviewed to shortlisted. Add notes and ratings, and compare finalists side by side." },
    { id: "reports", Art: ReportArt, t: "Reports you can share", d: "Scores per skill area with the candidate's own answers, and a read-only link for hiring managers that expires." },
  ];
  const fair = [
    ["AI assists, you decide", "Nobody is rejected automatically. Every CV can be opened, including those below your threshold."],
    ["No body-language scoring", "Eye contact, posture and nerves are never part of what you see, so bad webcams and disabilities don't count against anyone."],
    ["Consent first", "Candidates see who is hiring and that AI reviews their interview, and agree before they start."],
    ["Same yardstick", "Every interview covers the same skill areas, so scores stay comparable even when the questions differ."],
  ];
  const steps = ["Paste the job description", "Upload CVs and get a ranked list", "Invite your shortlist, or anyone by email, to an interview or test", "Compare, shortlist and decide"];

  return (
    <>
      <Hero
        eyebrow="For recruiters and hiring teams"
        title="Screen hundreds of CVs. Interview the best,"
        accent="automatically."
        body="Proveo ranks every CV against your job description, runs consistent AI video interviews with your shortlist, and gives your team a clear board to decide on."
        visual={<BoardMock />}
      >
        <a href="#request" className="btn-primary !px-6 !py-3">Request access</a>
        <Link href="/login?next=/employers" className="btn-ghost !px-6 !py-3">Employer sign in</Link>
      </Hero>

      <section className="grid gap-4 sm:grid-cols-2">
        {features.map((f) => (
          <div key={f.id} id={f.id} className="grid scroll-mt-28 grid-cols-[120px_1fr] items-center gap-5 rounded-3xl border border-line bg-surface p-5">
            <div className="aspect-[3/2]"><f.Art /></div>
            <div>
              <h3 className="font-semibold">{f.t}</h3>
              <p className="mt-1 text-sm text-muted">{f.d}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-[32px] bg-linear-to-br from-[#1e1b4b] via-[#312e81] to-brand-dark p-8 text-white shadow-xl shadow-indigo-900/20 sm:p-10">
        <h2 className="font-serif text-3xl font-semibold">How it works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/15">
              <p className="font-serif text-3xl font-extrabold text-emerald-300">{i + 1}</p>
              <p className="mt-2 text-sm font-medium">{s}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="fair" className="scroll-mt-28">
        <div className="mb-5 flex items-center gap-3">
          <span className="h-10 w-14"><ShieldArt /></span>
          <h2 className="font-serif text-3xl font-semibold">Built to be fair</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {fair.map(([t, d]) => (
            <div key={t} className="card">
              <h3 className="font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="request" className="grid scroll-mt-28 gap-8 rounded-[32px] border border-line bg-surface p-8 sm:p-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 className="font-serif text-3xl font-semibold">Request access</h2>
          <p className="mt-3 text-muted">Tell us a little about your hiring. We&apos;ll set up your workspace, usually within one working day, and share plans that fit your volume.</p>
          <ul className="mt-5 space-y-2 text-sm">
            <li><span className="text-emerald-600">✓</span> Free trial with 100 CV screens and 10 interviews</li>
            <li><span className="text-emerald-600">✓</span> Add HR colleagues to your workspace (logins depend on your plan)</li>
            <li><span className="text-emerald-600">✓</span> Built for bulk hiring in India</li>
          </ul>
        </div>
        {requestsOpen ? <EmployerRequestForm /> : <p className="card text-sm text-muted">We&apos;re not taking new employer requests right now. Please check back soon.</p>}
      </section>
    </>
  );
}
