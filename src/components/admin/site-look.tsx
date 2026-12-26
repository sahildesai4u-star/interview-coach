"use client";
import { useEffect, useRef, useState } from "react";
import { Ic } from "./icons";
/** The unpublished site itself, on a phone or as wide as a computer, right beside the buttons that decide about it. */
export function SiteLook({ src, live, name }: { src: string; live: string; name: string }) {
  const [what, setWhat] = useState<"phone" | "wide">("phone"), [side, setSide] = useState<"new" | "live">("new"), [on, setOn] = useState(false), box = useRef<HTMLDivElement>(null), [w, setW] = useState(380);
  useEffect(() => { const el = box.current; if (!el) return; const o = new ResizeObserver(() => setW(el.clientWidth)); o.observe(el); return () => o.disconnect(); }, []);
  useEffect(() => setOn(false), [side, what]);
  const at = side === "new" ? src : live, scale = what === "wide" ? w / 1280 : 1;
  return (
    <div className="look" ref={box}>
      <div className="bar">
        <div className="seg" role="group" aria-label="Screen"><button type="button" aria-pressed={what === "phone"} onClick={() => setWhat("phone")}>Phone</button><button type="button" aria-pressed={what === "wide"} onClick={() => setWhat("wide")}>Computer</button></div>
        {live && <div className="seg" role="group" aria-label="Version"><button type="button" aria-pressed={side === "new"} onClick={() => setSide("new")}>New</button><button type="button" aria-pressed={side === "live"} onClick={() => setSide("live")}>Open now</button></div>}
        <a className="btn slim" href={at} target="_blank" rel="noopener noreferrer"><Ic n="open" size={17} />Full size</a>
      </div>
      <div className={`glass ${what}`} data-on={on} style={what === "wide" ? { height: Math.round(860 * scale) } : undefined}><iframe key={`${what}${side}`} src={at} title={`${name}, ${side === "new" ? "the version to check" : "the version that is open"}`} onLoad={() => setOn(true)} style={what === "wide" ? { width: 1280, height: 860, transform: `scale(${scale})`, transformOrigin: "0 0" } : undefined} /></div>
    </div>
  );
}
