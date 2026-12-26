"use client";
import { useState } from "react";
export type Day = { label: string; long: string; value: number };
/** Bars over time in one colour. The last one is still filling up, so it is drawn in stripes. */
export function Bars({ days, money, unit = "", what, open = true }: { days: Day[]; money?: boolean; unit?: string; what: string; /** The last bar is not over yet. */ open?: boolean }) {
  const [at, setAt] = useState<number | null>(null), top = Math.max(1, ...days.map((d) => d.value)), say = (n: number) => `${money ? "₹" : ""}${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}${unit}`;
  const step = (e: React.KeyboardEvent, i: number) => { const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1; if (n >= 0 && n < days.length) { e.preventDefault(); (e.currentTarget.parentElement?.children[n] as HTMLElement)?.focus(); } };
  return (
    <figure className="chart" style={{ marginTop: 22 }}>
      <span className="peak num">most {say(Math.max(0, ...days.map((d) => d.value)))}</span>
      <div className="plot" onPointerLeave={() => setAt(null)}>
        {days.map((d, i) => <button type="button" key={d.long} tabIndex={i === (at ?? days.length - 1) ? 0 : -1} className={open && i === days.length - 1 ? "now" : undefined} aria-label={`${d.long}: ${say(d.value)}${open && i === days.length - 1 ? " so far" : ""}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onKeyDown={(e) => step(e, i)}><i style={{ height: d.value ? `max(4px, ${(d.value / top) * 100}%)` : 0, "--i": i } as React.CSSProperties} /></button>)}
        {at !== null && <div className="tip" style={{ left: `clamp(70px, ${((at + 0.5) / days.length) * 100}%, calc(100% - 70px))` }}><b className="num">{say(days[at].value)}</b> {days[at].long}</div>}
      </div>
      <div className="axis"><span>{days[0]?.label}</span>{days.length > 8 && <span>{days[Math.floor(days.length / 2)].label}</span>}<span>{open ? "now" : days.at(-1)?.label}</span></div>
      <details className="asrows"><summary>See {what} as a list</summary><div className="scroll" style={{ marginTop: 8, maxHeight: 260, overflow: "auto" }}><table className="tbl"><tbody>{[...days].reverse().map((d) => <tr key={d.long}><td>{d.long}</td><td className="r">{say(d.value)}</td></tr>)}</tbody></table></div></details>
    </figure>
  );
}
