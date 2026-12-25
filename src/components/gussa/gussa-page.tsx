import { CALLERS } from "@/lib/gussa/shared";
import type { Challenge } from "@/lib/gussa/token";
import Ring from "./ring";

/** The Gussa Test on its own page, for links from reels, chats and friends. */
export default function GussaPage({ rival }: { rival?: Challenge & { code: string } }) {
  const c = CALLERS[rival?.caller || "verma"];
  return (
    <div className="pb-6">
      <section className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.05fr] lg:pt-8">
        <div>
          <h1 className="text-[2.7rem] sm:text-[3.8rem] lg:text-[4.1rem]">{rival ? `${rival.score} is the score to beat.` : "He's furious. Pick up."}</h1>
          <p className="mt-4 max-w-[34rem] text-[1.1rem] leading-relaxed text-muted sm:mt-6 sm:text-[1.15rem]">
            {rival
              ? `Whoever sent you this took ${c.name} from ${rival.start} to ${rival.final} in ${rival.replies === 1 ? "one reply" : `${rival.replies} replies`}. You get the same angry customer.`
              : "Calm down an angry customer, out loud, in Hinglish or English. Then two interviewers discuss you when they think you've left the room."}
          </p>
        </div>
        <Ring where="page" caller={rival?.caller} lang={rival?.lang} rival={rival ? { score: rival.score, final: rival.final, code: rival.code } : undefined} />
      </section>
      <ul className="mt-10 grid gap-x-10 gap-y-3 border-t border-ink/15 pt-6 text-[1.02rem] text-ink/85 sm:grid-cols-3">
        <li><b className="block">About three minutes</b>You get up to six replies.</li>
        <li><b className="block">Free, no sign-up</b>Your score and what to fix are free too.</li>
        <li><b className="block">Nothing is recorded</b>Your browser turns your voice into words. We keep the score, not what you said.</li>
      </ul>
    </div>
  );
}
