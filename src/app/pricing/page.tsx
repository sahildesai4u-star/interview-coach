import Link from "next/link";
import { Tick } from "@/components/ui";
import type { Metadata } from "next";
import { ANNUAL_MONTHS_CHARGED, APP_NAME, ATS_FREE_PER_MONTH, FIRST_REPORT_PRICE, MODES, ORG_PLANS, PACKS, TEST_PACK, VERIFIED_PRICE, WEEK_PASS, type InterviewMode, type OrgPlan, type PackId } from "@/lib/config";
import { getPrices } from "@/lib/pricing";
import { Price } from "@/components/price";
import JsonLd from "@/components/json-ld";
import { breadcrumbs, graph, seo } from "@/lib/seo";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ for?: string }> }): Promise<Metadata> {
  if ((await searchParams).for === "employers")
    return seo({
      title: "Employer pricing: CV screening and AI interviews · Proveo",
      description: "Monthly plans and one-off packs for CV screening, candidate tests and AI interviews, in rupees. Start with a free trial, no card needed.",
      path: "/hire/pricing",
    });
  return seo({
    title: "Mock interview and English test prices · Proveo",
    description: "What Proveo costs: chat interviews are free, your score is always free, and full reports, English retests and CV rewrites are paid one at a time.",
    path: "/pricing",
  });
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Tabs({ employers }: { employers: boolean }) {
  const tab = (on: boolean) => `px-1 pb-1 text-[0.95rem] font-semibold transition-colors border-b-[3px] ${on ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`;
  return (
    <nav className="flex gap-6" aria-label="Prices for">
      <Link href="/pricing" aria-current={!employers ? "page" : undefined} className={tab(!employers)}>For job seekers</Link>
      <Link href="/hire/pricing" aria-current={employers ? "page" : undefined} className={tab(employers)}>For employers</Link>
    </nav>
  );
}


const BIG = { fontStretch: "118%" } as const;

export default async function Pricing({ searchParams }: { searchParams: Promise<{ for?: string; billing?: string }> }) {
  const sp = await searchParams;
  const employers = sp.for === "employers";
  return (
    <div className="space-y-16 pb-6 pt-2">
      <JsonLd data={graph(employers ? breadcrumbs(["For employers", "/hire"], ["Pricing", "/hire/pricing"]) : breadcrumbs(["Pricing", "/pricing"]))} />
      <div>
        <Tabs employers={employers} />
        <h1 className="mt-10 max-w-[18ch] text-[2.6rem] sm:text-[4rem]">{employers ? "Pay for hiring, not for seats." : "See your score free. Pay for the full picture."}</h1>
        <p className="mt-5 max-w-[56ch] text-[1.1rem] text-muted">{employers ? "Start free, then pick the plan that matches how many people you hire." : "Prices in Indian rupees. No subscription, and nothing renews automatically."}</p>
      </div>
      {employers ? <EmployerPricing annual={sp.billing === "annual"} /> : <CandidatePricing />}
      <p className="text-sm text-muted">
        Pay by UPI, card, net banking or wallet through Razorpay. See our <Link href="/refund" className="underline underline-offset-4">refund policy</Link> and <Link href="/terms" className="underline underline-offset-4">terms</Link>.
      </p>
    </div>
  );
}

async function CandidatePricing() {
  const prices = await getPrices();
  return (
    <>
      <section aria-label="Interview reports" className="grid overflow-hidden rounded-[14px] border border-ink/15 bg-surface md:grid-cols-3">
        {(Object.keys(MODES) as InterviewMode[]).map((key, i) => {
          const m = MODES[key];
          return (
            <div key={key} className={`flex flex-col p-7 ${i ? "border-t border-line md:border-l md:border-t-0" : ""}`}>
              <h2 className="text-xl font-bold">{m.label}</h2>
              <p className="mt-4 text-5xl font-bold" style={BIG}><Price price={prices.modes[key].price} full={m.priceInr} /></p>
              <p className="mt-1 text-sm text-muted">{key === "text" ? "Always free" : "Per full report. Your overall score is always free."}</p>
              <p className="mt-4 text-ink/85">{m.blurb}</p>
              <ul className="mt-5 flex-1 space-y-2 text-[0.95rem]">{m.features.map((f) => <li key={f} className="flex gap-2.5"><Tick />{f}</li>)}</ul>
              <Link href="/start/practice" className={`${key === "video" ? "btn-primary" : "btn-ghost"} mt-7`}>{key === "text" ? "Start free" : `Try ${key === "audio" ? "an" : "a"} ${m.label.toLowerCase()}`}</Link>
            </div>
          );
        })}
      </section>

      <p className="-mt-8 text-[1.05rem]">
        <span className="hand mr-2 inline-block -rotate-1 text-xl text-brand">first one&apos;s cheaper:</span>
        your first paid report is just <b className="hl">{inr(FIRST_REPORT_PRICE)}</b>, voice or video, once per account.
      </p>

      <section id="pass" className="scroll-mt-24 grid items-center gap-10 rounded-[14px] bg-ink p-8 text-white sm:p-12 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="hand -rotate-1 text-xl text-accent">interview coming up?</p>
          <h2 className="mt-2 text-[2rem] font-bold leading-tight sm:text-[2.6rem]">Interview Week Pass</h2>
          <p className="mt-3 max-w-[52ch] text-white/75">Everything for the week before a real interview: practise every day, fix your CV and check your English.</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[`${WEEK_PASS.reports} voice or video reports`, `${WEEK_PASS.cvRewrites} ATS-friendly CV rewrite`, `${WEEK_PASS.englishTests} spoken English retest`, `Valid for ${WEEK_PASS.days} days`].map((x) => (
              <li key={x} className="flex gap-2.5"><Tick light />{x}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-[10px] bg-surface p-7 text-ink">
          <p className="text-muted">One payment</p>
          <p className="text-6xl font-bold" style={BIG}>{inr(WEEK_PASS.priceInr)}</p>
          <p className="mt-2 text-sm text-muted">Worth {inr(MODES.audio.priceInr * WEEK_PASS.reports + prices.cvBuild.full + prices.englishTest.full)} or more if bought separately</p>
          <Link href="/start/practice" className="btn-primary mt-6 w-full !py-3">Get the Week Pass</Link>
          <p className="mt-3 text-center text-sm text-muted">You buy it from your dashboard after signing in.</p>
        </div>
      </section>

      <section aria-labelledby="more">
        <h2 id="more" className="text-[2rem] font-bold">Tests, CV and certificate</h2>
        <ul className="mt-8 border-t-2 border-ink">
          {[
            { name: "Spoken English test", price: <>Free</>, unit: <>first test, then <Price price={prices.englishTest.price} full={prices.englishTest.full} /> per retest</>, d: "Read, repeat and speak. A score out of 100, your band and what to fix. Tests an employer sends you are always free." },
            { name: "Typing test", price: <>Free</>, unit: <>up to 10 a day</>, d: "Words per minute and accuracy on a real office passage, in 1, 3 or 5 minutes." },
            { name: "CV Studio", price: <Price price={prices.cvBuild.price} full={prices.cvBuild.full} />, unit: <>per ATS-friendly rewrite</>, d: <>{ATS_FREE_PER_MONTH} free ATS check every month, then <Price price={prices.atsCheck.price} full={prices.atsCheck.full} /> each. See your new score and a preview before you pay.</> },
            { name: "Proveo Verified", price: <>{inr(VERIFIED_PRICE)}</>, unit: <>per certificate</>, d: "A shareable link to your English band and best interview score, for your CV and LinkedIn." },
          ].map((r) => (
            <li key={r.name} className="grid gap-x-8 gap-y-2 border-b border-ink/15 py-6 md:grid-cols-[14rem_12rem_1fr] md:items-baseline">
              <h3 className="text-xl font-bold">{r.name}</h3>
              <p><span className="text-3xl font-bold" style={BIG}>{r.price}</span><span className="block text-sm text-muted">{r.unit}</span></p>
              <p className="max-w-[56ch] text-ink/85">{r.d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="packs">
        <h2 id="packs" className="text-[2rem] font-bold">Packs that never expire</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {(Object.keys(PACKS) as PackId[]).map((id) => (
            <div key={id} className="flex items-baseline justify-between rounded-[12px] border border-line bg-surface px-6 py-5">
              <span className="text-lg font-semibold">{PACKS[id].label}</span>
              <span className="text-right"><b className="text-3xl font-bold" style={BIG}>{inr(prices.packs[id].price)}</b><span className="block text-sm text-brand">you save {inr(prices.packs[id].save)}</span></span>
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
  const tab = (on: boolean) => `px-1 pb-1 text-sm font-semibold border-b-[3px] ${on ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`;
  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-6 rounded-[14px] bg-ink p-7 text-white sm:p-9">
        <div>
          <p className="hand -rotate-1 text-xl text-accent">try it first</p>
          <p className="mt-1 text-[1.8rem] font-bold leading-tight">Free trial: {t.period}, no card</p>
          <p className="mt-2 text-white/75">{t.screens} CV screens, {t.interviews} AI interviews and {t.tests} tests. Your workspace is ready in a minute.</p>
        </div>
        <Link href="/start/hiring" className="inline-flex items-center rounded-[10px] bg-accent px-6 py-3 font-semibold text-ink transition-colors hover:bg-white">Start the free trial</Link>
      </section>

      <div className="flex gap-6">
        <Link href="/hire/pricing" className={tab(!annual)}>Monthly</Link>
        <Link href="/hire/pricing?billing=annual" className={tab(annual)}>Yearly, 2 months free</Link>
      </div>

      <section aria-label="Plans" className="grid overflow-hidden rounded-[14px] border border-ink/15 bg-surface md:grid-cols-2 lg:grid-cols-4">
        {order.map((k, i) => {
          const p = ORG_PLANS[k];
          const monthly = p.period === "month";
          const price = monthly && annual ? p.priceInr * ANNUAL_MONTHS_CHARGED : p.priceInr;
          const per = p.interviews ? Math.round(p.priceInr / p.interviews) : p.tests ? Math.round(p.priceInr / p.tests) : 0;
          return (
            <div key={k} className={`flex flex-col p-6 ${i ? "border-t border-line md:border-t-0" : ""} ${i % 2 ? "md:border-l" : ""} ${i === 2 ? "lg:border-l" : ""} ${i >= 2 ? "md:border-t lg:border-t-0" : ""}`}>
              <h2 className="text-xl font-bold">{p.label}{k === "starter" && <span className="hand ml-2 text-base font-normal text-brand">most teams pick this</span>}</h2>
              <p className="mt-4 text-4xl font-bold" style={BIG}>{inr(price)}</p>
              <p className="text-sm text-muted">{monthly ? (annual ? "per year, billed yearly" : "per month") : "one-off, no renewal"}</p>
              {per > 0 && <p className="mt-2 text-sm"><span className="hl font-semibold">about {inr(per)} per {p.interviews ? "interview" : "test"}</span></p>}
              <p className="mt-4 text-[0.95rem] text-ink/85">{p.bestFor}</p>
              <ul className="mt-4 flex-1 space-y-2 text-[0.95rem]">
                {p.interviews > 0 && <li className="flex gap-2.5"><Tick />{p.interviews} AI interviews</li>}
                {p.screens > 0 && <li className="flex gap-2.5"><Tick />{p.screens.toLocaleString("en-IN")} CV screens</li>}
                <li className="flex gap-2.5"><Tick />{p.tests ? `${p.tests} tests a month` : "Aptitude, English and typing tests included"}</li>
                <li className="flex gap-2.5"><Tick />{p.seats === 1 ? "1 HR login" : `Up to ${p.seats} HR logins`}</li>
                {p.overInterview > 0 && <li className="text-sm text-muted">Extra: {inr(p.overInterview)} per interview, {inr(p.overScreen)} per CV</li>}
              </ul>
              <Link href="/start/hiring" className={`${k === "starter" ? "btn-primary" : "btn-ghost"} mt-6`}>Start free, upgrade any time</Link>
            </div>
          );
        })}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-[12px] border border-line bg-surface p-6">
          <p className="text-lg font-bold">Test pack: {inr(TEST_PACK.priceInr)}</p>
          <p className="mt-1 text-muted">{TEST_PACK.tests} extra aptitude, English or typing tests, one-off. Adds to your trial or Tests plan.</p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface p-6">
          <p className="text-lg font-bold">Enterprise</p>
          <p className="mt-1 text-muted">200 or more hires a month, custom volumes, invoicing or several teams? <Link href="/hire#request" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">Talk to us</Link>.</p>
        </div>
      </section>
      {annual && <p className="text-sm text-muted">Yearly billing is set up with you: choose your plan, then ask for yearly billing in Plan &amp; usage.</p>}
    </>
  );
}
