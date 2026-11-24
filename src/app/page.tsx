import Link from "next/link";
import { MODES, PACKS, type InterviewMode, type PackId } from "@/lib/config";
import { getPrices, formatEnds } from "@/lib/pricing";
import { Price, PromoBanner } from "@/components/price";

const steps = [
  { t: "Upload your CV", d: "Add your latest CV and the role you're aiming for." },
  { t: "Take the interview", d: "AI asks questions built from your CV and target role — just like a real panel." },
  { t: "Get your report", d: "Scores, what went well, what to fix, and better sample answers for every question." },
];

const cvFeatures = [
  "Free ATS score for your target role",
  "Missing keywords recruiters search for",
  "AI rewrite into an ATS-friendly CV",
  "Download as Word or PDF",
];

const feedback = [
  "Answer quality & structure (STAR)",
  "Role knowledge",
  "Pauses, pace & filler words",
  "Tone & confidence",
  "Posture, eye contact & gestures",
  "Composure under pressure",
];

export default async function Home() {
  const prices = await getPrices();
  return (
    <div className="space-y-16">
      {prices.promo.active && <PromoBanner pct={prices.promo.pct} ends={formatEnds(prices.promo.endsAt)} />}
      <section className="pt-6 text-center">
        <p className="mx-auto mb-4 w-fit rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
          AI mock interviews for your exact role
        </p>
        <h1 className="mx-auto max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
          Walk into your next interview <span className="text-brand">already prepared</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-muted">
          Practise with an AI interviewer that reads your CV, asks the questions real hiring managers ask,
          and tells you exactly what to improve.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/login" className="btn-primary">Start free practice</Link>
          <a href="#pricing" className="btn-ghost">See pricing</a>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.t} className="card">
            <div className="mb-3 grid h-8 w-8 place-items-center rounded-full bg-accent/15 font-bold text-accent">{i + 1}</div>
            <h3 className="font-semibold">{s.t}</h3>
            <p className="mt-1 text-sm text-muted">{s.d}</p>
          </div>
        ))}
      </section>

      <section className="card">
        <h2 className="text-xl font-bold">What your report covers</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {feedback.map((f) => (
            <li key={f} className="flex items-center gap-2 text-sm">
              <span className="text-brand">✓</span> {f}
            </li>
          ))}
        </ul>
      </section>

      <section className="card grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <h2 className="text-xl font-bold">CV Studio — get past the ATS filter</h2>
          <p className="mt-1 text-sm text-muted">Most companies use ATS software to filter CVs before a human reads them. See your score free, then get a rewrite that never invents experience.</p>
          <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">{cvFeatures.map((f) => <li key={f}>✓ {f}</li>)}</ul>
        </div>
        <div className="text-center">
          <p className="text-3xl font-extrabold"><Price price={prices.cvBuild.price} full={prices.cvBuild.full} /></p>
          <p className="text-xs text-muted">per CV · ATS score free</p>
          <Link href="/login" className="btn-primary mt-3">Check my CV</Link>
        </div>
      </section>

      <section id="pricing" className="space-y-4">
        <h2 className="text-center text-2xl font-bold">Simple pricing — pay only after your interview</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {Object.entries(MODES).map(([key, m]) => (
            <div key={key} className={`card ${key === "video" ? "ring-2 ring-brand" : ""}`}>
              <h3 className="font-semibold">{m.label}</h3>
              <p className="mt-2 text-3xl font-extrabold"><Price price={prices.modes[key as InterviewMode].price} full={m.priceInr} /></p>
              <p className="mt-2 text-sm text-muted">{m.blurb}</p>
              <ul className="mt-3 space-y-1 text-xs">{m.features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
              {!m.available && <p className="mt-3 text-xs font-semibold text-accent">Coming soon</p>}
            </div>
          ))}
        </div>
        <p className="text-center text-sm text-muted">See your overall score free. Pay by UPI or card to unlock the full report.</p>
        <p className="text-center text-sm">
          Practising a lot?{" "}
          {(Object.keys(PACKS) as PackId[]).map((id, i) => (
            <span key={id}>{i > 0 && " · "}<b>{PACKS[id].label} for ₹{prices.packs[id].price}</b></span>
          ))}
        </p>
        <p className="text-center text-xs text-muted">🔒 Your audio and video never leave your phone — only your words and scores are saved.</p>
      </section>
    </div>
  );
}
