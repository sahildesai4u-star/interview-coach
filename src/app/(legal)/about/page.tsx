import Link from "next/link";
import { ContactLink } from "@/components/contact-link";
import JsonLd from "@/components/json-ld";
import { APP_NAME, BUSINESS_ADDRESS, WEEK_PASS } from "@/lib/config";
import { GUIDES } from "@/lib/interview-guides";
import { getPrices } from "@/lib/pricing";
import { SITE, SOCIAL, breadcrumbs, graph, organization, seo } from "@/lib/seo";
import { SITE_HOST } from "@/lib/site";
import { serverTranscribeEnabled } from "@/lib/transcribe";

export const metadata = seo({
  title: "About Proveo: AI interview practice from Navi Mumbai",
  description: "What Proveo is, who it is for, what it costs and who runs it, with a short description and logo for anyone writing about it.",
  path: "/about",
});

export const dynamic = "force-dynamic";

export default async function About() {
  const fallback = serverTranscribeEnabled();
  const prices = await getPrices();
  const facts: [string, React.ReactNode][] = [
    ["What it is", <>A website for practising job interviews with an AI interviewer, and for hiring teams to run their first round</>],
    ["For job seekers", <><Link href="/start/practice">Mock interviews</Link> by chat, voice or video, a <Link href="/start/english-test">spoken English test</Link>, a <Link href="/start/typing-test">typing test</Link>, a <Link href="/start/cv-studio">CV check</Link> and <Link href="/interview-questions">{GUIDES.length} free interview guides</Link></>],
    ["For employers", <><Link href="/hire">CV ranking, tests by email and AI interviews</Link>, with a 14-day free trial</>],
    ["What it costs", <>Chat interviews and your overall score are free. Full reports are ₹{prices.modes.audio.price} (voice) and ₹{prices.modes.video.price} (video), or ₹{WEEK_PASS.priceInr} for {WEEK_PASS.reports} reports in a week. <Link href="/pricing">All prices</Link></>],
    ["Where", <>Online across India. Based in {BUSINESS_ADDRESS}</>],
    ["Contact", <ContactLink key="c" />],
  ];
  return (
    <>
      <JsonLd data={graph(organization, { "@type": "AboutPage", url: `${SITE}/about`, name: "About Proveo", about: { "@id": organization["@id"] } }, breadcrumbs(["About", "/about"]))} />
      <h1>About {APP_NAME}</h1>
      <p>
        {APP_NAME} helps job seekers in India walk into interviews prepared. Our AI interviewer reads your CV, asks the
        questions a real hiring manager for your target role would ask, and gives you honest, specific feedback, on
        what you said, and in audio and video interviews, on how you said it.
      </p>

      <h2>{APP_NAME} in short</h2>
      <dl className="divide-y divide-line border-y border-line">
        {facts.map(([k, v]) => (
          <div key={k} className="grid gap-1 py-3 sm:grid-cols-[9.5rem_1fr] sm:gap-5">
            <dt className="font-semibold">{k}</dt>
            <dd className="text-ink/85">{v}</dd>
          </div>
        ))}
      </dl>

      <h2>Why we built it</h2>
      <p>
        {APP_NAME} was started by an operations manager with years of experience hiring and leading teams in BPO and
        banking operations. Interviewing candidates showed a clear pattern: many good candidates don&apos;t fail because they
        lack ability. They fail because they&apos;ve never practised answering out loud, under pressure, with someone
        pointing out what to fix. Mock interviews with a coach are expensive and hard to
        find. {APP_NAME} makes that practice affordable and available any time.
      </p>

      <h2>What makes us different</h2>
      <ul>
        <li>Questions are built from <b>your CV and your target role</b>, not a generic list.</li>
        <li>Feedback covers content, structure, pace, pauses, filler words, eye contact and posture.</li>
        <li>You see your score first and <b>pay only if you want the full report</b>.</li>
        <li>Your audio and video are analysed on your own device and never stored{fallback ? ". Only if live captions fail is that one answer's audio sent to be turned into text, then discarded" : " or uploaded"}.</li>
      </ul>

      <h2>Who we are</h2>
      <p>
        {APP_NAME} is an independent business based in {BUSINESS_ADDRESS}. Reach us through <ContactLink />, or follow{" "}
        {APP_NAME} on <a href={SOCIAL.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a> and{" "}
        <a href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>. The same team runs{" "}
        <a href="https://studio.proveo.in">Proveo Studio</a>, which builds websites and web apps for small businesses.
      </p>

      <h2 id="press" className="scroll-mt-24">Writing about {APP_NAME}?</h2>
      <p>You&apos;re welcome to use this description and the logo.</p>
      <blockquote className="border-l-[3px] border-accent bg-deep/60 px-5 py-4 text-ink/85">
        Proveo ({SITE_HOST}) is an AI interview practice platform for job seekers in India. It reads a candidate&apos;s CV, asks
        the questions a hiring manager for that role would ask, and marks up every answer. It also has a spoken English
        test, a typing test and a CV check, and a hiring workspace where employers can rank CVs, send tests and run
        consistent AI interviews.
      </blockquote>
      <p>
        <a href="/proveo-logo.png" download>Download the logo</a> (PNG, 512 by 512). For questions or a demo, contact us through <ContactLink />.
      </p>
    </>
  );
}
