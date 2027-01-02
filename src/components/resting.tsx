"use client";
import { useState } from "react";
import { say } from "@/lib/say";
import { showPhone } from "@/lib/time";
import type { Lang, Site, Tri } from "@/lib/types";
import { vars } from "@/lib/worlds";

const LANG_NAMES: Record<Lang, string> = { en: "English", mr: "मराठी", hi: "हिंदी" };
/** What visitors see when a plan has lapsed: enough to reach the clinic, nothing more. */
export function Resting({ site: s }: { site: Site }) {
  const [l, setL] = useState<Lang>(s.langs[0]);
  const t = (x: Tri) => x[l] || x.en;
  return (
    <div className="site resting" style={vars(s.world, s.tone, s)} lang={l}>
      <div className="langs" role="group" aria-label={say("lang", l)}>{s.langs.map((x) => <button key={x} type="button" lang={x} aria-pressed={x === l} onClick={() => setL(x)}>{x === "en" ? "EN" : LANG_NAMES[x]}</button>)}</div>
      <main><div className="signboard"><b>{t(s.name)}</b><span>{t(s.kind)}</span></div><div className="slats"><div><h1>{say("resting", l, s.trade)}</h1><p>{say("restingText", l, s.trade)}</p>{s.phone && <a className="btn" href={`tel:${s.phone}`}>{say("call", l)} {showPhone(s.phone)}</a>}{t(s.address) && <p>{t(s.address)}</p>}</div></div></main>
    </div>);
}
