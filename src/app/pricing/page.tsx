import Link from "next/link";
import type { Metadata } from "next";
import { ANNUAL_MONTHS_CHARGED, APP_NAME, ATS_FREE_PER_MONTH, FIRST_REPORT_PRICE, MODES, ORG_PLANS, PACKS, TEST_PACK, VERIFIED_PRICE, WEEK_PASS, type InterviewMode, type OrgPlan, type PackId } from "@/lib/config";
import { getPrices } from "@/lib/pricing";
import { Price } from "@/components/price";

export const metadata: Metadata = { title: `Pricing · ${APP_NAME}`, description: "Simple prices for candidates and employers. See your interview score free; employers start with a free trial." };

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Tabs({ employers }: { employers: boolean }) {
  const tab = (on: boolean) => `rounded-full px-5 py-2 text-sm font-semibold transition ${on ? "bg-ink text-white shadow-md" : "text-muted hover:text-ink"}`;
  return (
    <div className="mx-auto flex w-fit gap-1 rounded-full border border-line bg-white/80 p-1 shadow-sm">
      <Link href="/pricing" className={tab(!employers)}>For candidates</Link>
      <Link href="/pricing?for=employers" className={tab(employers)}>For employers</Link>
    </div>
  );
}

export default async function Pricing({ searchParams }: { searchParams: Promise<{ for?: string; billing?: string }> }) {
  const sp = await searchParams;
  const employers = sp.for === "employers";
  return (
    <div className="space-y-14 pb-6">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Pricing</p>
        <h1 className="mx-auto mt-3 max-w-3xl font-serif text-4xl font-extrabold leading-tight sm:text-6xl">{employers ? "Pay for hiring, not for seats." : "See your score free. Pay for the full picture."}</h1>
        <p className="mx-auto mt-4 max-w-xl text-muted">{employers ? "Start free, then pick the plan that matches how many people you hire." : "Prices in Indian rupees, no subscription and nothing renews automatically."}</p>
        <div className="mt-8"><Tabs employers={employers} /></div>
      </div>
      {employers ? <EmployerPricing annual={sp.billing === "annual"} /> : <CandidatePricing />}
      <p className="text-center text-xs text-muted">
        UPI, cards, net banking and wallets via Razorpay. See our <Link href="/refund" className="underline">refund policy</Link> and <Link href="/terms" className="underline">terms</Link>.
      </p>
    </div>
  );
}

async function CandidatePricing() {
  const prices = await getPrices();
  return (
    <>
      <section className="grid gap-5 md:grid-cols-3">
        {(Object.keys(MODES) as InterviewMode[]).map((key) => {
          const m = MODES[key];
          const hot = key === "video";
          return (
            <div key={key} className={`relative flex flex-col rounded-[28px] p-7 ${hot ? "bg-ink text-white shadow-2xl shadow-indigo-900/30" : "border border-line bg-white shadow-sm"}`}>
              {hot && <span className="absolute -top-3 right-6 rounded-full bg-emerald-400 px-3 py-1 text-[11px] font-bold text-emerald-950">Most realistic</span>}
              <h3 className="font-semibold">{m.label}</h3>
              <p className="mt-3 font-serif text-5xl font-extrabold"><Price price={prices.modes[key].price} full={m.priceInr} /></p>
              <p className={`mt-1 text-xs ${hot ? "text-white/60" : "text-muted"}`}>{key === "text" ? "always free" : "per full report · overall score always free"}</p>
              <p className={`mt-3 text-sm ${hot ? "text-white/75" : "text-muted"}`}>{m.blurb}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">{m.features.map((f) => <li key={f} className="flex gap-2"><span className={hot ? "text-emerald-300" : "text-emerald-600"}>✓</span>{f}</li>)}</ul>
              <Link href="/login" className={`mt-7 inline-flex justify-center rounded-full px-5 py-3 text-sm font-semibold transition ${hot ? "bg-white text-ink" : "bg-raised hover:bg-brand hover:text-white"}`}>{key === "text" ? "Start free" : "Try it"}</Link>
            </div>
          );
        })}
      </section>

      <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-center text-sm">
        <b>First report offer:</b> your first paid report is just <b>{inr(FIRST_REPORT_PRICE)}</b>, audio or video. Once per account.
      </div>

      <section id="pass" className="scroll-mt-28 grid items-center gap-8 overflow-hidden rounded-[36px] bg-linear-to-br from-[#1e1b4b] via-[#312e81] to-brand-dark p-8 text-white shadow-2xl shadow-indigo-900/30 sm:p-12 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">Interview coming up?</p>
          <h2 className="mt-3 font-serif text-3xl font-extrabold sm:text-4xl">Interview Week Pass</h2>
          <p className="mt-3 text-white/75">Everything you need for the week before a real interview: practise every day, fix your CV and check your English.</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[`${WEEK_PASS.reports} audio or video reports`, `${WEEK_PASS.cvRewrites} ATS-friendly CV rewrite`, `${WEEK_PASS.englishTests} spoken English retest`, `Valid for ${WEEK_PASS.days} days`].map((x) => (
              <li key={x} className="flex gap-2 text-sm"><span className="text-emerald-300">✓</span>{x}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl bg-white p-7 text-ink">
          <p className="text-sm text-muted">One payment</p>
          <p className="font-serif text-5xl font-extrabold">{inr(WEEK_PASS.priceInr)}</p>
          <p className="mt-1 text-sm text-muted">Worth {inr(MODES.audio.priceInr * WEEK_PASS.reports + prices.cvBuild.full + prices.englishTest.full)}+ if bought separately</p>
          <Link href="/login?next=/dashboard" className="btn-primary mt-6 w-full !py-3">Get the Week Pass</Link>
          <p className="mt-3 text-center text-xs text-muted">Buy it from your dashboard after signing in</p>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <div className="card">
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Spoken English test</p>
          <p className="mt-3 font-serif text-3xl font-extrabold">Free</p>
          <p className="text-sm text-muted">first test, then <Price price={prices.englishTest.price} full={prices.englishTest.full} /> per retest</p>
          <p className="mt-3 text-sm">Read, repeat and speak. Get a score out of 100, your band and what to fix. Tests an employer sends you are always free.</p>
        </div>
        <div className="card">
          <p className="text-xs font-bold uppercase tracking-wider text-brand">CV Studio</p>
          <p className="mt-3 font-serif text-3xl font-extrabold"><Price price={prices.cvBuild.price} full={prices.cvBuild.full} /></p>
          <p className="text-sm text-muted">per ATS-friendly rewrite</p>
          <p className="mt-3 text-sm">{ATS_FREE_PER_MONTH} free ATS check every month, then <Price price={prices.atsCheck.price} full={prices.atsCheck.full} /> each. See your new score and a preview before you pay.</p>
        </div>
        <div className="card">
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Proveo Verified</p>
          <p className="mt-3 font-serif text-3xl font-extrabold">{inr(VERIFIED_PRICE)}</p>
          <p className="text-sm text-muted">per certificate</p>
          <p className="mt-3 text-sm">A shareable link to your English band and best interview score, for your CV and LinkedIn.</p>
        </div>
      </section>

      <section className="card">
        <p className="font-semibold">Packs that never expire</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(Object.keys(PACKS) as PackId[]).map((id) => (
            <div key={id} className="flex items-center justify-between rounded-2xl bg-deep px-5 py-4">
              <span className="font-medium">{PACKS[id].label}</span>
              <span><b className="font-serif text-xl">{inr(prices.packs[id].price)}</b> <span className="text-xs font-semibold text-emerald-700">save {inr(prices.packs[id].save)}</span></span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function EmployerPricing({ annual }: { annual: boolean }) {
  const order: OrgPlan[] = ["tests", "payg", "starter", "growth"];
  const t = ORG_PLANS.trial;
  const tab = (on: boolean) => `rounded-full px-4 py-1.5 text-xs font-semibold ${on ? "bg-brand text-white" : "text-muted hover:text-ink"}`;
  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-emerald-200 bg-linear-to-r from-emerald-50 to-white p-6">
        <div>
          <p className="font-serif text-xl font-bold">Free trial: {t.period}, no card</p>
          <p className="text-sm text-muted">{t.screens} CV screens · {t.interviews} AI interviews · {t.tests} tests. Your workspace is live in a minute.</p>
        </div>
        <Link href="/employers/start" className="btn-primary">Start free trial</Link>
      </section>

      <div className="flex justify-center">
        <div className="flex gap-1 rounded-full border border-line bg-white p-1">
          <Link href="/pricing?for=employers" className={tab(!annual)}>Monthly</Link>
          <Link href="/pricing?for=employers&billing=annual" className={tab(annual)}>Annual · 2 months free</Link>
        </div>
      </div>

      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {order.map((k) => {
          const p = ORG_PLANS[k];
          const hot = k === "starter";
          const monthly = p.period === "month";
          const price = monthly && annual ? p.priceInr * ANNUAL_MONTHS_CHARGED : p.priceInr;
          const per = p.interviews ? Math.round(p.priceInr / p.interviews) : p.tests ? Math.round(p.priceInr / p.tests) : 0;
          return (
            <div key={k} className={`relative flex flex-col rounded-[28px] p-6 ${hot ? "bg-ink text-white shadow-2xl shadow-indigo-900/30" : "border border-line bg-white shadow-sm"}`}>
              {hot && <span className="absolute -top-3 right-6 rounded-full bg-emerald-400 px-3 py-1 text-[11px] font-bold text-emerald-950">Most popular</span>}
              <h3 className="font-semibold">{p.label}</h3>
              <p className="mt-3 font-serif text-4xl font-extrabold">{inr(price)}</p>
              <p className={`text-xs ${hot ? "text-white/60" : "text-muted"}`}>{monthly ? (annual ? "per year, billed yearly" : "per month") : "one-off, no renewal"}</p>
              {per > 0 && <p className={`mt-2 inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-bold ${hot ? "bg-white/10 text-emerald-300" : "bg-emerald-50 text-emerald-700"}`}>≈ {inr(per)} per {p.interviews ? "interview" : "test"}</p>}
              <p className={`mt-3 text-sm ${hot ? "text-white/75" : "text-muted"}`}>{p.bestFor}</p>
              <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                {p.interviews > 0 && <li>✓ {p.interviews} AI interviews</li>}
                {p.screens > 0 && <li>✓ {p.screens.toLocaleString("en-IN")} CV screens</li>}
                <li>✓ {p.tests ? `${p.tests} tests a month` : "Aptitude and English tests included"}</li>
                <li>✓ {p.seats === 1 ? "1 HR login" : `Up to ${p.seats} HR logins`}</li>
                {p.overInterview > 0 && <li className={hot ? "text-white/60" : "text-muted"}>Extra: {inr(p.overInterview)}/interview · {inr(p.overScreen)}/CV</li>}
              </ul>
              <Link href="/employers/start" className={`mt-6 inline-flex justify-center rounded-full px-5 py-3 text-sm font-semibold ${hot ? "bg-white text-ink" : "bg-raised hover:bg-brand hover:text-white"}`}>Start free, upgrade anytime</Link>
            </div>
          );
        })}
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="card">
          <p className="font-semibold">Test pack · {inr(TEST_PACK.priceInr)}</p>
          <p className="mt-1 text-sm text-muted">{TEST_PACK.tests} extra aptitude or spoken English tests, one-off. Adds to your trial or Tests plan.</p>
        </div>
        <div className="card">
          <p className="font-semibold">Enterprise</p>
          <p className="mt-1 text-sm text-muted">200+ hires a month, custom volumes, invoicing or several teams? <Link href="/?for=employers#request" className="font-semibold text-brand">Talk to us</Link>.</p>
        </div>
      </section>
      {annual && <p className="text-center text-xs text-muted">Annual billing is set up with you: choose your plan, then ask for annual billing in Plan &amp; usage.</p>}
    </>
  );
}
