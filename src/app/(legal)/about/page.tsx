import { ContactLink } from "@/components/contact-link";
import { APP_NAME, BUSINESS_ADDRESS } from "@/lib/config";
import { serverTranscribeEnabled } from "@/lib/transcribe";

export const metadata = { title: `About us · ${APP_NAME}` };

export const dynamic = "force-dynamic";

export default function About() {
  const fallback = serverTranscribeEnabled();
  return (
    <>
      <h1>About {APP_NAME}</h1>
      <p>
        {APP_NAME} helps job seekers in India walk into interviews prepared. Our AI interviewer reads your CV, asks the
        questions a real hiring manager for your target role would ask, and gives you honest, specific feedback — on
        what you said, and in audio and video interviews, on how you said it.
      </p>

      <h2>Why we built it</h2>
      <p>
        {APP_NAME} was started by an operations manager with years of experience hiring and leading teams in BPO and
        banking operations. Interviewing candidates showed a clear pattern: many good candidates don't fail because they
        lack ability — they fail because they've never practised answering out loud, under pressure, with someone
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
        {APP_NAME} is an independent business based in {BUSINESS_ADDRESS}. Reach us through <ContactLink />.
      </p>
    </>
  );
}
