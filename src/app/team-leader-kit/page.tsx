import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Tick } from "@/components/ui";
import PayButton from "@/components/pay-button";
import { TL_KIT, type KitFile } from "@/lib/config";
import { getPrices } from "@/lib/pricing";
import { isAdminUser } from "@/lib/admin";
import { hasBoughtKit } from "@/lib/kit";
import { getUser } from "@/lib/supabase/server";
import { isOn } from "@/lib/switches";
import { KitButton, Quiz } from "./quiz";

// Not linked from the site, not in the sitemap and hidden from search until the kit goes on sale.
// Buying waits for the "kit_sales" switch in Admin. The kit's own files live in private storage, never in this repository.
export const metadata: Metadata = {
  title: "Team Leader Interview Kit for BPO agents · Proveo",
  description: "45 questions with full spoken answers, eight timed tests and an Excel test that marks itself. For BPO agents going for an IJP or an outside team leader job.",
  alternates: { canonical: "/team-leader-kit" },
  robots: { index: false, follow: false },
};

const BIG = { fontStretch: "118%" } as const;
const delay = (d: string) => ({ ["--d" as string]: d });

const INSIDE: [string, string][] = [
  ["45 questions, answered in full", "What they're checking, an answer you can say in about a minute, the mistake to avoid, and what they may ask next. From “your friend is late again” to “SLA is at 68%, what now?”"],
  ["Your five stories", "For people who've never had the TL title. Turn floor support, buddy work and supervisor calls into proof."],
  ["Eight timed tests", "Shrinkage, staffing, a full week's roster, attrition, reading a team's numbers and an email to a client. Every step is worked out."],
  ["An Excel practice test", "480 calls, 12 tasks and an instant check on each answer. It also has a roster that counts your cover, and calculators you can use after you get the job."],
  ["Three role plays", "Defensive agent, angry customer, late friend. Word for word, with a mark sheet."],
  ["A 90-day plan and a formula card", "One page to take into the room, and one to read outside the door."],
];

const PAGES: [string, string, string][] = [
  ["cover", "Cover", "Cover of the Team Leader Interview Kit"],
  ["question", "A question and its answer", "Question 26, about AHT going up by 45 seconds, with its model answer"],
  ["numbers", "The numbers, in plain words", "Shrinkage and absenteeism explained with examples"],
  ["read-the-team", "Read the team", "Test 7, a table of ten agents to read"],
  ["supervisor-call", "The supervisor call", "The supervisor call role play"],
  ["formula-card", "Formula card", "The formula card"],
];

const FAQ: [string, string][] = [
  ["Do I need a laptop?", "Only for the Excel test, and even that opens in Google Sheets on a phone. It's easier on a bigger screen. The phone PDF is made for a phone."],
  ["Is it for voice or non-voice?", "Both. The numbers and examples use calls. For chat, email or back office, the people questions are the same, and most of the formulas work with “cases” in place of “calls”."],
  ["Are these questions from a particular company?", "No. They're based on what candidates have reported in public and on what team leader job posts ask for. Your panel will have its own."],
  ["Where do I find my files later?", "Sign in and come back to this page. They stay in your account, on any phone or computer."],
  ["Can I use the answers as they are?", "Use the shape and put in your own facts. Every example is made up, and a panel can check yours with one message."],
  ["Can I get a refund?", "If a file doesn't open or you were charged twice, yes. Because you get the files straight away and can see sample pages first, we don't refund a change of mind."],
];

function Heading({ children, id }: { children: React.ReactNode; id?: string }) {
  return <h2 id={id} className="scroll-mt-28 text-[2rem] font-bold leading-[1.05] sm:text-[2.6rem]">{children}</h2>;
}

type Access = "buyer" | "admin" | null;

function BuyButton({ label, className = "", onSale, signedIn }: { label: string; className?: string; onSale: boolean; signedIn: boolean }) {
  const look = `btn-primary !px-6 !py-3 !text-base ${className}`;
  if (!onSale) return <KitButton label={label} className={className} />;
  if (!signedIn) return <Link href={`/login?signup=1&next=${encodeURIComponent("/team-leader-kit#buy")}`} className={look}>{label}</Link>;
  return <PayButton body={{ tlKit: true }} label={label} className={look} />;
}

function Downloads({ access }: { access: Access }) {
  return (
    <div className="rounded-[10px] bg-surface p-7 text-ink">
      <p className="text-[1.7rem] font-bold leading-tight">Your kit is ready</p>
      <p className="mt-2 text-muted">{access === "admin" ? "You can open the files because you're an admin. Buyers see this same box." : "It stays in your account, so you can come back for it."}</p>
      <ul className="mt-5 divide-y divide-line border-y border-line">
        {(Object.keys(TL_KIT.files) as KitFile[]).map((id) => (
          <li key={id}>
            <a href={`/api/kit/${id}`} className="group flex items-center justify-between gap-4 py-4">
              <span>
                <span className="block font-semibold">{TL_KIT.files[id].label}</span>
                <span className="block text-sm text-muted">{TL_KIT.files[id].note}</span>
              </span>
              <span className="font-semibold underline decoration-accent decoration-[3px] underline-offset-4 group-hover:decoration-ink">Download</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">A file won&apos;t open? <Link href="/support" className="underline underline-offset-4">Tell us</Link> and we&apos;ll sort it out.</p>
    </div>
  );
}

export default async function TeamLeaderKit({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const [{ user }, onSale, { view }, { kit }] = await Promise.all([getUser(), isOn("kit_sales"), searchParams, getPrices()]);
  const PRICE = `₹${kit}`;
  let access: Access = null;
  if (user) access = (await hasBoughtKit(user.id)) ? "buyer" : (await isAdminUser(user.id)) ? "admin" : null;
  // On a private preview only, ?view=bought shows the page as a buyer sees it. The downloads still check who is asking.
  if (!access && view === "bought" && process.env.VERCEL_ENV === "preview") access = "buyer";
  const buy = { onSale, signedIn: Boolean(user) };

  return (
    <div className="space-y-20 pb-8 sm:space-y-28">
      <section className="grid items-center gap-14 pt-4 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div>
          <h1 className="text-[2.9rem] sm:text-[4rem] lg:text-[4.35rem]">From agent to team leader</h1>
          <p className="mt-6 max-w-[34rem] text-[1.15rem] leading-relaxed text-muted">45 questions with full spoken answers, eight timed tests and an Excel test that marks itself. For BPO agents going for an IJP or an outside team leader job.</p>
          <div className="mt-8 flex flex-wrap items-start gap-x-6 gap-y-4">
            {access ? <a href="#buy" className="btn-primary !px-6 !py-3 !text-base">Download your kit</a> : <BuyButton label={`Get the kit for ${PRICE}`} {...buy} />}
            <a href="#pages" className="py-3 font-semibold underline decoration-accent decoration-[3px] underline-offset-[6px] hover:decoration-ink">See sample pages</a>
          </div>
          <p className="mt-5 text-[0.95rem] text-muted">One payment. A PDF for your phone, a PDF to print, and an Excel file.</p>
        </div>
        <figure className="reveal rounded-[6px] border border-ink/15 bg-surface px-5 py-6 shadow-[0_1px_0_rgba(20,33,61,0.06),0_30px_60px_-36px_rgba(20,33,61,0.45)] sm:px-7 sm:py-7">
          <p className="text-[1.3rem] font-bold leading-snug">“You&apos;ve never led a team. Why should we take that risk?”</p>
          <p className="mt-4 text-[1.05rem] leading-[1.75] text-ink/90">
            “That&apos;s a fair question. I haven&apos;t had the title, so let me tell you which parts of the job I&apos;ve already done.{" "}
            <span className="hl" style={delay("0.5s")}>I&apos;ve run the team huddle on eleven days</span> when my TL was on leave. I handle supervisor calls on my shift,{" "}
            <span className="hl" style={delay("1.1s")}>about four or five a week</span>. What I haven&apos;t done is appraisals and formal warnings…”
          </p>
          <figcaption className="note hand mt-4 text-[1.2rem] text-brand" style={{ ...delay("1.7s"), ["--tilt" as string]: "-1deg", transform: "rotate(-1deg)" }}>He told me the gap before I found it. Now I trust the rest.</figcaption>
        </figure>
      </section>

      <section aria-labelledby="inside">
        <Heading id="inside">What you get</Heading>
        <ul className="mt-10 border-t-2 border-ink">
          {INSIDE.map(([t, d]) => (
            <li key={t} className="grid gap-x-10 gap-y-2 border-b border-ink/15 py-6 md:grid-cols-[20rem_1fr] md:items-baseline">
              <h3 className="text-[1.35rem] font-bold leading-tight">{t}</h3>
              <p className="max-w-[62ch] text-ink/85">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="try" className="grid gap-8 rounded-[14px] bg-ink px-5 py-10 text-white sm:px-10 sm:py-12 lg:grid-cols-[1fr_1.15fr] lg:items-center">
        <div>
          <Heading id="try">Try one now</Heading>
          <p className="mt-4 max-w-[40ch] text-white/75">A team lead candidate in India reported a question like this one. It sounds easy.</p>
        </div>
        <Quiz />
      </section>

      <section aria-labelledby="pages">
        <Heading id="pages">See inside</Heading>
        <p className="mt-3 text-muted">These are pages from the phone version. Tap one to read it full size.</p>
        <ul className="-mx-5 mt-8 flex snap-x gap-5 overflow-x-auto px-5 pb-4" tabIndex={0} aria-label="Sample pages">
          {PAGES.map(([file, caption, alt]) => (
            <li key={file} className="w-[232px] shrink-0 snap-center">
              <a href={`/team-leader-kit/${file}.png`} target="_blank" rel="noopener" className="block border border-line transition-colors hover:border-ink">
                <Image src={`/team-leader-kit/${file}.png`} alt={alt} width={800} height={1680} unoptimized className="block h-auto w-full" />
              </a>
              <p className="mt-2.5 text-[0.95rem] text-muted">{caption}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-12 md:grid-cols-2">
        <div>
          <h2 className="text-[1.7rem] font-bold">It&apos;s for you if</h2>
          <ul className="mt-5 space-y-3">
            {["You're an agent, SME or senior associate going for your first TL role", "An IJP is open, or will be soon", "You freeze when they ask for shrinkage or a roster", "You've been told you “don't have TL experience”"].map((x) => <li key={x} className="flex gap-2.5"><Tick />{x}</li>)}
          </ul>
        </div>
        <div>
          <h2 className="text-[1.7rem] font-bold">It isn&apos;t for you if</h2>
          <ul className="mt-5 space-y-3">
            {["You already lead teams and want a manager's role", "You want a script to memorise. Panels notice", "You want a job guarantee. Nobody can honestly sell you one"].map((x) => (
              <li key={x} className="flex gap-3"><span aria-hidden="true" className="mt-[0.7em] h-[3px] w-3.5 shrink-0 bg-pen" />{x}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="buy" className="grid scroll-mt-24 items-center gap-10 rounded-[14px] bg-ink px-5 py-10 text-white sm:px-10 sm:py-12 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <Heading>{access ? "Answer out loud, then read ours" : "Practise the hard questions before the panel asks them"}</Heading>
          {access ? (
            <p className="mt-4 max-w-[48ch] text-white/75">The panel will hear your answer, not read it. When you&apos;ve done a few, <Link href="/start/practice" className="text-white underline underline-offset-4">try them with the AI interviewer</Link>.</p>
          ) : (
            <p className="mt-4 max-w-[48ch] text-white/75">Not sure yet? Our <Link href="/interview-questions/team-leader" className="text-white underline underline-offset-4">free team leader guide</Link> has 11 questions with short tips. The kit gives you full answers, the tests and the Excel file.</p>
          )}
        </div>
        {access ? (
          <Downloads access={access} />
        ) : (
          <div className="rounded-[10px] bg-surface p-7 text-ink">
            <p className="text-6xl font-bold" style={BIG}>{PRICE}</p>
            <p className="mt-2 text-muted">One payment, no subscription</p>
            <ul className="mt-5 space-y-2">{["Phone PDF and print PDF", "Excel practice test", "Corrections to this edition, free"].map((x) => <li key={x} className="flex gap-2.5"><Tick />{x}</li>)}</ul>
            <div className="mt-6"><BuyButton label="Get the kit" className="w-full" {...buy} /></div>
            <p className="mt-3 text-center text-sm text-muted">{onSale && !user ? "You'll sign in first, so the files stay in your account. " : ""}UPI, card or net banking through Razorpay.</p>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-3xl" aria-labelledby="kit-faq">
        <Heading id="kit-faq">Good to know</Heading>
        <div className="mt-8 border-t border-ink/15">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-b border-ink/15 py-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-lg font-semibold">
                {q}
                <svg viewBox="0 0 20 20" className="mt-1 h-5 w-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 4v12M4 10h12" /></svg>
              </summary>
              <p className="mt-3 max-w-[68ch] text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
