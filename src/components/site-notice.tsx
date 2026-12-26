"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";

export type Notice = { text: string; link: string; linkLabel: string; tone: "note" | "good" | "warn"; who: "all" | "candidates" | "employers" } | null;
export type Paused = { heading: string; text: string; till: string | null } | null;

const LOOK = { note: "bg-ink text-white", good: "bg-accent text-ink", warn: "bg-pen text-white" };

/** One line on top of the site, written in the admin. A visitor who closes it doesn't see that line again. */
export function SiteNotice({ notice, employer }: { notice: Notice; employer: boolean }) {
  const [shut, setShut] = useState(false);
  const key = notice ? `notice:${notice.text.slice(0, 60)}` : "";
  useEffect(() => { try { setShut(Boolean(key && localStorage.getItem(key))); } catch { /* storage blocked */ } }, [key]);
  if (!notice || shut || (notice.who === "employers" && !employer) || (notice.who === "candidates" && employer)) return null;
  return (
    <div role="status" className={`flex items-center justify-center gap-3 px-4 py-2.5 text-center text-[0.95rem] font-medium print:hidden ${LOOK[notice.tone]}`}>
      <span className="flex-1">
        {notice.text}{" "}
        {notice.link && <a href={notice.link} className="font-bold underline underline-offset-4">{notice.linkLabel || "Read more"}</a>}
      </span>
      <button type="button" aria-label="Close this notice" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xl leading-none hover:bg-black/10" onClick={() => { setShut(true); try { localStorage.setItem(key, "1"); } catch { /* storage blocked */ } }}>×</button>
    </div>
  );
}

/** What everyone but an admin sees while the site is paused. */
export function PausedScreen({ heading, text, till }: { heading: string; text: string; till: string | null }) {
  return (
    <main id="main" className="grid min-h-[100svh] place-items-center px-6 py-16 text-center">
      <div>
        <Logo text="text-2xl" />
        <h1 className="mt-10 text-[2.6rem] sm:text-[4rem]"><span className="hl">{heading}</span></h1>
        <p className="mx-auto mt-6 max-w-[46ch] text-lg text-muted">{text || "We're making Proveo better. Nothing you saved is lost."}</p>
        {till && <p className="mt-4 font-semibold">Open again by {new Date(till).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", hour: "numeric", minute: "2-digit" })}</p>}
      </div>
    </main>
  );
}
