import type { CSSProperties, ReactNode } from "react";

/** A shop's front: painted board, rolling shutter, enamel address plate. Shutter up means the site is open. */
export function Front({ name, kind, up = 1, plate, plateNote, children, className = "", label }: { name: string; kind?: string; up?: number; plate?: string; plateNote?: ReactNode; children?: ReactNode; className?: string; label?: string }) {
  const parts = name.trim().split(/\s+/), n = [...name].length;
  // Long names are painted on two lines, so the letters stay large.
  const longest = n <= 15 ? n : parts.reduce((best, _, i) => Math.min(best, Math.max([...parts.slice(0, i).join(" ")].length, [...parts.slice(i).join(" ")].length)), n);
  return (
    <div className={`front ${className}`} style={{ "--n": Math.max(9, longest), "--up": up } as CSSProperties} role={label ? "img" : undefined} aria-label={label}>
      <div className="fboard"><i /><i /><b key={name.length > 0 ? "on" : "off"}>{name}</b>{kind && <span>{kind}</span>}</div>
      <div className="froll" />
      <div className="fopen">{children}<div className="fshut"><i /></div></div>
      <div className="fstep" />
      {plate && <div className="fplate"><i /><i /><b>{plate}</b>{plateNote && <span>{plateNote}</span>}</div>}
    </div>
  );
}
